import dns from "node:dns/promises";
import net from "node:net";
import * as cheerio from "cheerio";
import { prisma } from "./prisma";
import { enrichCardWithAi } from "./ai";
import { indexCardChunks } from "./embeddings";

const FETCH_TIMEOUT_MS = 8000;
const MAX_REDIRECTS = 5;
const MAX_HTML_BYTES = 2 * 1024 * 1024; // 2 MB RAM cap
const MAX_EXTRACTED_CHARS = 50_000;

function isPrivateIp(ip: string): boolean {
  // Handle IPv4-mapped IPv6 like "::ffff:127.0.0.1"
  const lowerIp = ip.toLowerCase();
  const normalized = lowerIp.startsWith("::ffff:") ? lowerIp.slice(7) : lowerIp;

  if (net.isIPv4(normalized)) {
    const parts = normalized.split(".").map(Number);
    const [a, b] = parts;

    if (a === 0) return true; // 0.0.0.0/8 (this network)
    if (a === 10) return true; // 10.0.0.0/8 (private LAN)
    if (a === 127) return true; // 127.0.0.0/8 (localhost loopback)
    if (a === 169 && b === 254) return true; // 169.254.0.0/16 (cloud metadata!)
    if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12 (Docker/private)
    if (a === 192 && b === 168) return true; // 192.168.0.0/16 (home router/LAN)
    if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 (CGNAT)
    if (a >= 224) return true; // Multicast & reserved
    return false;
  }

  if (net.isIPv6(normalized)) {
    const lower = normalized.toLowerCase();
    if (lower === "::1" || lower === "::") return true; // Loopback / unspecified
    if (lower.startsWith("fc") || lower.startsWith("fd")) return true; // Unique local
    if (
      lower.startsWith("fe8") ||
      lower.startsWith("fe9") ||
      lower.startsWith("fea") ||
      lower.startsWith("feb")
    ) {
      return true; // Link-local
    }
    return false;
  }

  return true;
}

async function assertSafePublicUrl(rawUrl: string): Promise<URL> {
  const parsed = new URL(rawUrl);

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error("Only http and https URLs are allowed.");
  }

  const hostname = parsed.hostname.toLowerCase();
  if (
    hostname === "localhost" ||
    hostname.endsWith(".localhost") ||
    hostname.endsWith(".local") ||
    hostname.endsWith(".internal")
  ) {
    throw new Error("Private or local URLs are not allowed.");
  }

  // If the URL already uses a raw IP (e.g. http://127.0.0.1), check it directly
  if (net.isIP(hostname)) {
    if (isPrivateIp(hostname)) {
      throw new Error("Private IP addresses are not allowed.");
    }
    return parsed;
  }

  // Otherwise resolve the domain via DNS and verify EVERY returned IP
  const records = await dns.lookup(hostname, { all: true });
  if (records.length === 0) {
    throw new Error("Could not resolve website domain.");
  }

  for (const record of records) {
    if (isPrivateIp(record.address)) {
      throw new Error("Domain resolves to a private IP address.");
    }
  }

  return parsed;
}

async function readResponseWithLimit(
  res: Response,
  maxBytes: number,
): Promise<string> {
  const contentLength = Number(res.headers.get("content-length"));
  if (contentLength && contentLength > maxBytes) {
    throw new Error("Page is too large to fetch (over 2 MB).");
  }

  if (!res.body) {
    return "";
  }

  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    totalBytes += value.byteLength;
    if (totalBytes > maxBytes) {
      await reader.cancel();
      throw new Error("Page is too large to fetch (over 2 MB).");
    }
    chunks.push(value);
  }

  const merged = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }

  return new TextDecoder("utf-8", { fatal: false }).decode(merged);
}

async function safeFetchPage(initialUrl: string): Promise<{
  body: string;
  isPlainText: boolean;
}> {
  let currentUrl = initialUrl;

  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    await assertSafePublicUrl(currentUrl);

    const res = await fetch(currentUrl, {
      redirect: "manual",
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      headers: {
        "User-Agent":
          "Mozilla/5.0 (compatible; BrainDropBot/1.0; +https://braindrop.app)",
        Accept: "text/html,application/xhtml+xml,text/plain;q=0.9,*/*;q=0.1",
      },
    });

    // Follow redirects manually so we SSRF-check EVERY destination
    if (res.status >= 300 && res.status < 400) {
      const location = res.headers.get("location");
      if (!location) {
        throw new Error(`Redirect (${res.status}) missing location header.`);
      }
      currentUrl = new URL(location, currentUrl).toString();
      continue;
    }

    if (!res.ok) {
      throw new Error(`Website returned HTTP ${res.status}.`);
    }

    const contentType = (res.headers.get("content-type") ?? "").toLowerCase();
    const isHtml =
      contentType.includes("text/html") ||
      contentType.includes("application/xhtml+xml") ||
      contentType === "";
    const isPlainText = contentType.includes("text/plain");

    if (!isHtml && !isPlainText) {
      throw new Error(
        `Unsupported content type (${contentType.split(";")[0]}).`,
      );
    }

    const body = await readResponseWithLimit(res, MAX_HTML_BYTES);
    return { body, isPlainText };
  }

  throw new Error("Too many redirects.");
}

function cleanWhitespace(text: string): string {
  return text
    .replace(/\r\n/g, "\n")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function extractReadableContent(
  rawBody: string,
  isPlainText: boolean,
): { title: string | null; text: string | null } {
  if (isPlainText) {
    const cleaned = cleanWhitespace(rawBody).slice(0, MAX_EXTRACTED_CHARS);
    return { title: null, text: cleaned || null };
  }

  const $ = cheerio.load(rawBody);

  // 1. Pick the cleanest title before removing any tags
  const rawTitle =
    $('meta[property="og:title"]').attr("content") ||
    $('meta[name="twitter:title"]').attr("content") ||
    $("title").first().text() ||
    $("h1").first().text() ||
    "";

  const title = cleanWhitespace(rawTitle).slice(0, 200) || null;

  // 2. Strip layout/script noise before extracting body text
  $("script, style, noscript, iframe, svg, nav, footer, aside, form").remove();

  // Add newlines after block tags so paragraphs don't glue together
  $("p, h1, h2, h3, h4, li, blockquote, pre, div, br").append("\n");

  const articleText = $("article").first().text();
  const mainText = $("main").first().text();
  const bodyText = $("body").text();

  const chosen =
    articleText.trim().length > 200
      ? articleText
      : mainText.trim().length > 200
        ? mainText
        : bodyText;

  const text = cleanWhitespace(chosen).slice(0, MAX_EXTRACTED_CHARS) || null;
  return { title, text };
}

export function getHostnameFallback(rawUrl: string): string {
  try {
    return new URL(rawUrl).hostname.replace(/^www\./, "");
  } catch {
    return rawUrl;
  }
}

export async function ingestLinkCard(
  cardId: string,
  options?: { autoTitle?: boolean },
): Promise<void> {
  const card = await prisma.card.findUnique({
    where: { id: cardId },
    select: {
      id: true,
      type: true,
      link: true,
      title: true,
    },
  });

  if (!card || card.type !== "LINK" || !card.link) {
    return;
  }

  try {
    const { body, isPlainText } = await safeFetchPage(card.link);
    const { title: extractedTitle, text } = extractReadableContent(
      body,
      isPlainText,
    );

    if (!text && !extractedTitle) {
      await prisma.card.updateMany({
        where: { id: card.id, link: card.link, ingestStatus: "PENDING" },
        data: {
          ingestStatus: "FAILED",
          ingestError:
            "Could not extract readable text (site may require JavaScript or login).",
        },
      });
      return;
    }

    const shouldUpdateTitle =
      extractedTitle &&
      (options?.autoTitle || card.title === getHostnameFallback(card.link));

    const hasTextForAi = Boolean((text ?? extractedTitle)?.trim());

    const updated = await prisma.card.updateMany({
      where: { id: card.id, link: card.link, ingestStatus: "PENDING" },
      data: {
        ...(shouldUpdateTitle ? { title: extractedTitle } : {}),
        extractedText: text,
        ingestStatus: "READY",
        ingestError: null,
        aiStatus: hasTextForAi ? "PENDING" : "NONE",
      },
    });

    if (updated.count === 0) {
      return;
    }

    if (hasTextForAi) {
      await enrichCardWithAi(card.id);
      await indexCardChunks(card.id);
    }
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to fetch website.";

    await prisma.card.updateMany({
      where: { id: card.id, link: card.link, ingestStatus: "PENDING" },
      data: {
        ingestStatus: "FAILED",
        ingestError: message.slice(0, 300),
      },
    });
  }
}
