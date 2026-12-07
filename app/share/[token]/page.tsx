import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import Image from "next/image";
import Link from "next/link";

function getSafeHttpUrl(rawUrl: string | null): string | null {
  if (!rawUrl) return null;
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export default async function SharedCardPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;

  const card = await prisma.card.findUnique({
    where: { shareToken: token },
    select: {
      type: true,
      title: true,
      content: true,
      link: true,
      createdAt: true,
      user: {
        select: {
          name: true,
        },
      },
    },
  });

  if (!card) {
    notFound();
  }

  const safeLink = getSafeHttpUrl(card.link);

  return (
    <div className="min-h-screen bg-neutral-950 text-white flex flex-col">
      {/* Minimal public top bar — no sidebar, no user actions */}
      <header className="h-16 border-b border-neutral-800 px-6 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2">
          <Image src="/braindrop.svg" alt="BrainDrop" width={24} height={24} />
          <span className="font-semibold tracking-tight">BrainDrop</span>
        </Link>
        <Link
          href="/signup"
          className="text-xs px-3 py-1.5 rounded-lg bg-white text-black font-medium hover:bg-neutral-200 transition-colors"
        >
          Create your BrainDrop
        </Link>
      </header>

      {/* Read-only shared card view */}
      <main className="flex-1 flex items-center justify-center p-6">
        <article className="w-full max-w-2xl border border-neutral-700 rounded-2xl bg-neutral-900 p-6 md:p-8 shadow-lg">
          <div className="flex items-center justify-between gap-4">
            <span className="text-[10px] font-semibold tracking-wider uppercase px-2.5 py-1 rounded-full bg-neutral-800 text-neutral-300 border border-neutral-700">
              {card.type}
            </span>
            <span className="text-xs text-neutral-500">
              Read-only shared card
            </span>
          </div>

          <h1 className="text-2xl font-bold mt-4 text-white wrap-break-word">
            {card.title}
          </h1>

          {card.type === "NOTE" && card.content && (
            <p className="mt-4 text-neutral-300 leading-relaxed whitespace-pre-wrap wrap-break-word">
              {card.content}
            </p>
          )}

          {card.type === "LINK" && (
            <div className="mt-4">
              {safeLink ? (
                <a
                  href={safeLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block text-sm text-blue-400 hover:underline break-all"
                >
                  {safeLink}
                </a>
              ) : (
                <p className="text-sm text-neutral-500">
                  Invalid or unsupported link URL.
                </p>
              )}
            </div>
          )}

          {card.type === "CANVAS" && (
            <p className="mt-4 text-sm text-neutral-400 italic">
              Canvas preview is not available yet.
            </p>
          )}

          <footer className="mt-8 pt-4 border-t border-neutral-800 flex items-center justify-between text-xs text-neutral-500">
            <span>
              Shared by {card.user.name ? card.user.name : "a BrainDrop user"}
            </span>
            <time dateTime={card.createdAt.toISOString()}>
              {new Date(card.createdAt).toLocaleDateString()}
            </time>
          </footer>
        </article>
      </main>
    </div>
  );
}
