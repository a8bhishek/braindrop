import Image from "next/image";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { FileText, Link2, Share2 } from "lucide-react";

export default async function Home() {
  const user = await getCurrentUser();

  return (
    <div className="min-h-screen bg-neutral-950 text-white flex flex-col">
      {/* Top navigation */}
      <header className="h-16 border-b border-neutral-800 px-6 flex items-center justify-between max-w-6xl w-full mx-auto">
        <Link href="/" className="flex items-center gap-2">
          <Image src="/braindrop.svg" alt="BrainDrop" width={24} height={24} />
          <span className="font-semibold tracking-tight">BrainDrop</span>
        </Link>

        <nav className="flex items-center gap-3">
          {user ? (
            <Link
              href="/dashboard"
              className="text-sm px-4 py-1.5 rounded-lg bg-white text-black font-medium hover:bg-neutral-200 transition-colors"
            >
              Open Dashboard
            </Link>
          ) : (
            <>
              <Link
                href="/login"
                className="text-sm px-3 py-1.5 text-neutral-300 hover:text-white transition-colors"
              >
                Login
              </Link>
              <Link
                href="/signup"
                className="text-sm px-4 py-1.5 rounded-lg bg-white text-black font-medium hover:bg-neutral-200 transition-colors"
              >
                Get Started
              </Link>
            </>
          )}
        </nav>
      </header>

      {/* Hero section */}
      <main className="flex-1 flex flex-col items-center justify-center px-6 py-16 text-center max-w-4xl mx-auto">
        <span className="text-xs font-medium px-3 py-1 rounded-full bg-neutral-900 border border-neutral-800 text-neutral-400">
          Your personal second brain
        </span>

        <h1 className="text-4xl md:text-5xl font-bold tracking-tight mt-6">
          Save what matters.{" "}
          <span className="text-neutral-400">Find it in seconds.</span>
        </h1>

        <p className="text-neutral-400 mt-4 max-w-xl text-base leading-relaxed">
          Capture notes, bookmarks, and ideas in one fast workspace — search
          instantly, organize cleanly, and share any card with a single link.
        </p>

        <div className="flex items-center gap-4 mt-8">
          {user ? (
            <Link
              href="/dashboard"
              className="px-6 py-2.5 rounded-xl bg-white text-black font-medium hover:bg-neutral-200 transition-colors"
            >
              Go to your Dashboard →
            </Link>
          ) : (
            <>
              <Link
                href="/signup"
                className="px-6 py-2.5 rounded-xl bg-white text-black font-medium hover:bg-neutral-200 transition-colors"
              >
                Create free account
              </Link>
              <Link
                href="/login"
                className="px-6 py-2.5 rounded-xl border border-neutral-700 text-neutral-300 hover:text-white hover:border-neutral-500 transition-colors"
              >
                Login
              </Link>
            </>
          )}
        </div>

        {/* Core features */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-16 w-full text-left">
          <div className="p-5 rounded-2xl border border-neutral-800 bg-neutral-900/60">
            <FileText className="w-5 h-5 text-neutral-300" />
            <h2 className="font-semibold text-sm mt-3">Notes & Ideas</h2>
            <p className="text-xs text-neutral-400 mt-1.5 leading-relaxed">
              Jot down quick thoughts or long notes and edit them cleanly in one
              place.
            </p>
          </div>

          <div className="p-5 rounded-2xl border border-neutral-800 bg-neutral-900/60">
            <Link2 className="w-5 h-5 text-neutral-300" />
            <h2 className="font-semibold text-sm mt-3">Smart Links</h2>
            <p className="text-xs text-neutral-400 mt-1.5 leading-relaxed">
              Bookmark articles and tools with instant search, filtering, and
              sorting.
            </p>
          </div>

          <div className="p-5 rounded-2xl border border-neutral-800 bg-neutral-900/60">
            <Share2 className="w-5 h-5 text-neutral-300" />
            <h2 className="font-semibold text-sm mt-3">One-Click Sharing</h2>
            <p className="text-xs text-neutral-400 mt-1.5 leading-relaxed">
              Generate private read-only links for individual cards and revoke
              access anytime.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
