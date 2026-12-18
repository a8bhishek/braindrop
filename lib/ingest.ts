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
  finalUrl: string;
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
    return { body, isPlainText, finalUrl: currentUrl };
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

function cleanMarkdown(text: string): string {
  return text
    .replace(/\r\n/g, "\n")
    .replace(/[ \t]+$/gm, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function resolveSafeHttpUrl(rawHref: string | undefined, baseUrl: string): string | null {
  if (!rawHref) return null;
  const trimmed = rawHref.trim();
  if (!trimmed || trimmed.startsWith("#")) return null;
  try {
    const resolved = new URL(trimmed, baseUrl);
    if (resolved.protocol === "http:" || resolved.protocol === "https:") {
      return resolved.toString();
    }
    return null;
  } catch {
    return null;
  }
}

function wrapInlineMarker(text: string, marker: string): string {
  if (!text.trim()) return text;
  const leading = text.match(/^\s*/)?.[0] ?? "";
  const trailing = text.match(/\s*$/)?.[0] ?? "";
  const core = text.trim();
  return `${leading}${marker}${core}${marker}${trailing}`;
}

function formatInlineCode(rawText: string): string {
  const cleaned = rawText.replace(/\s+/g, " ").trim();
  if (!cleaned) return "";
  const longestRun = Math.max(
    0,
    ...(cleaned.match(/`+/g) ?? []).map((run) => run.length),
  );
  const fence = "`".repeat(longestRun + 1);
  const needsPad = cleaned.startsWith("`") || cleaned.endsWith("`");
  return needsPad ? `${fence} ${cleaned} ${fence}` : `${fence}${cleaned}${fence}`;
}

type DomNode = ReturnType<cheerio.Cheerio<never>["end"]>[number];

function domChildrenToMarkdown(
  $: cheerio.CheerioAPI,
  nodes: DomNode[],
  baseUrl: string,
): string {
  return nodes.map((node) => nodeToMarkdown($, node, baseUrl)).join("");
}

function nodeToMarkdown(
  $: cheerio.CheerioAPI,
  node: DomNode,
  baseUrl: string,
): string {
  if (node.type === "text") {
    return node.data.replace(/\s+/g, " ");
  }

  if (node.type !== "tag") {
    return "";
  }

  const tag = node.tagName.toLowerCase();
  const $el = $(node);

  if (tag === "br") return "\n";
  if (tag === "hr") return "\n\n---\n\n";

  if (tag === "pre") {
    const $code = $el.find("code").first();
    const target = ($code.length > 0 ? $code : $el).clone();
    target.find("br").replaceWith("\n");
    const className = target.attr("class") ?? $el.attr("class") ?? "";
    const langMatch = className.match(/(?:language-|lang-)([a-z0-9_+-]+)/i);
    const lang = langMatch ? langMatch[1].toLowerCase() : "";
    const codeText = target.text().replace(/\r\n/g, "\n").trimEnd();
    if (!codeText.trim()) return "";
    const longestRun = Math.max(
      2,
      ...(codeText.match(/`+/g) ?? []).map((run) => run.length),
    );
    const fence = "`".repeat(Math.max(3, longestRun + 1));
    return `\n\n${fence}${lang}\n${codeText}\n${fence}\n\n`;
  }

  if (tag === "code" || tag === "kbd" || tag === "samp") {
    return formatInlineCode($el.text());
  }

  if (tag === "img") {
    return "";
  }

  if (tag === "table") {
    const rows: string[][] = [];
    $el.find("tr").each((_, tr) => {
      const cells = $(tr)
        .children("th, td")
        .map((__, cell) =>
          domChildrenToMarkdown($, $(cell).contents().toArray(), baseUrl)
            .replace(/\s+/g, " ")
            .replace(/\|/g, "\\|")
            .trim(),
        )
        .get();
      if (cells.length > 0) rows.push(cells);
    });
    if (rows.length === 0) return "";
    const colCount = Math.max(...rows.map((r) => r.length));
    const padRow = (r: string[]) =>
      `| ${Array.from({ length: colCount }, (_, i) => r[i] ?? "").join(" | ")} |`;
    const header = padRow(rows[0]);
    const divider = `| ${Array.from({ length: colCount }, () => "---").join(" | ")} |`;
    const body = rows.slice(1).map(padRow);
    return `\n\n${[header, divider, ...body].join("\n")}\n\n`;
  }

  if (tag === "ul" || tag === "ol") {
    const isOrdered = tag === "ol";
    const startAttr = Number.parseInt($el.attr("start") ?? "1", 10);
    const startNum = Number.isFinite(startAttr) && startAttr > 0 ? startAttr : 1;
    const items: string[] = [];

    $el.children("li").each((idx, li) => {
      const rawItem = domChildrenToMarkdown($, $(li).contents().toArray(), baseUrl).trim();
      if (!rawItem) return;
      const prefix = isOrdered ? `${startNum + idx}. ` : "- ";
      const indented = rawItem.replace(/\n+/g, "\n  ");
      items.push(`${prefix}${indented}`);
    });

    return items.length > 0 ? `\n\n${items.join("\n")}\n\n` : "";
  }

  const inner = domChildrenToMarkdown($, $el.contents().toArray(), baseUrl);

  if (tag === "h1" || tag === "h2" || tag === "h3" || tag === "h4" || tag === "h5" || tag === "h6") {
    const headingText = inner.replace(/\s+/g, " ").trim();
    if (!headingText) return "";
    const level = Number(tag.slice(1));
    return `\n\n${"#".repeat(level)} ${headingText}\n\n`;
  }

  if (tag === "blockquote") {
    const cleaned = cleanMarkdown(inner);
    if (!cleaned) return "";
    const quoted = cleaned
      .split("\n")
      .map((line) => (line.trim() ? `> ${line}` : ">"))
      .join("\n");
    return `\n\n${quoted}\n\n`;
  }

  if (tag === "p") {
    const trimmed = inner.trim();
    return trimmed ? `\n\n${trimmed}\n\n` : "";
  }

  if (tag === "strong" || tag === "b") {
    return wrapInlineMarker(inner, "**");
  }

  if (tag === "em" || tag === "i") {
    return wrapInlineMarker(inner, "*");
  }

  if (tag === "del" || tag === "s") {
    return wrapInlineMarker(inner, "~~");
  }

  if (tag === "a") {
    const label = inner.replace(/\s+/g, " ").trim();
    const safeUrl = resolveSafeHttpUrl($el.attr("href"), baseUrl);
    if (!label || !safeUrl) return inner;
    const escapedLabel = label.replace(/\[/g, "\\[").replace(/\]/g, "\\]");
    return `[${escapedLabel}](${safeUrl})`;
  }

  if (
    tag === "div" ||
    tag === "section" ||
    tag === "article" ||
    tag === "main" ||
    tag === "figure" ||
    tag === "figcaption" ||
    tag === "header"
  ) {
    return inner.trim() ? `\n\n${inner.trim()}\n\n` : "";
  }

  return inner;
}

function extractReadableContent(
  rawBody: string,
  isPlainText: boolean,
  baseUrl: string,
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

  // 2. Strip layout/script noise before extracting readable Markdown
  $(
    [
      "script",
      "style",
      "noscript",
      "iframe",
      "svg",
      "nav",
      "footer",
      "aside",
      "form",
      "button",
      "input",
      "select",
      "textarea",
      "body > header",
      '[role="navigation"]',
      '[role="banner"]',
      '[role="contentinfo"]',
      '[aria-hidden="true"]',
      ".sidebar",
      ".toc",
      ".table-of-contents",
      ".cookie-banner",
    ].join(", "),
  ).remove();

  const articleEl = $("article").first();
  const mainEl = $("main, [role='main']").first();
  const bodyEl = $("body").first();

  const rootEl =
    articleEl.text().trim().length > 200
      ? articleEl
      : mainEl.text().trim().length > 200
        ? mainEl
        : bodyEl;

  const rawMarkdown = domChildrenToMarkdown($, rootEl.contents().toArray(), baseUrl);
  const text = cleanMarkdown(rawMarkdown).slice(0, MAX_EXTRACTED_CHARS) || null;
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
    const { body, isPlainText, finalUrl } = await safeFetchPage(card.link);
    const { title: extractedTitle, text } = extractReadableContent(
      body,
      isPlainText,
      finalUrl,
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
