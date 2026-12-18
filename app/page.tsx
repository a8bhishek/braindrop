import Link from "next/link";
import { FileText, Link2, Share2 } from "lucide-react";
import BrandIcon from "@/components/BrandIcon";
import ThemeToggleButton from "@/components/ThemeToggleButton";
import { getCurrentUser } from "@/lib/auth";

export default async function Home() {
  const user = await getCurrentUser();

  return (
    <div className="min-h-screen bg-bd-editor text-bd-text flex flex-col">
      {/* Top navigation */}
      <header className="h-16 border-b border-bd-border bg-bd-editor/90 backdrop-blur-xs sticky top-0 z-20">
        <div className="h-full px-6 flex items-center justify-between max-w-6xl w-full mx-auto">
          <Link href="/" className="flex items-center gap-2">
            <BrandIcon className="w-5 h-5 text-bd-accent shrink-0" />
            <span className="font-semibold tracking-tight text-bd-text">
              BrainDrop
            </span>
          </Link>

          <nav className="flex items-center gap-2.5">
            <ThemeToggleButton />
            {user ? (
              <Link
                href="/dashboard"
                className="text-sm px-4 py-1.5 rounded-lg bg-bd-accent text-white font-medium hover:opacity-90 transition-opacity"
              >
                Open Dashboard
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="text-sm px-3 py-1.5 rounded-lg text-bd-text-muted hover:text-bd-text hover:bg-bd-surface-hover transition-colors"
                >
                  Login
                </Link>
                <Link
                  href="/signup"
                  className="text-sm px-4 py-1.5 rounded-lg bg-bd-accent text-white font-medium hover:opacity-90 transition-opacity"
                >
                  Get Started
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>

      {/* Hero section */}
      <main className="flex-1 flex flex-col items-center justify-center px-6 py-16 text-center max-w-4xl mx-auto">
        <span className="text-xs font-medium px-3 py-1 rounded-full bg-bd-surface border border-bd-border text-bd-text-muted">
          Your personal second brain
        </span>

        <h1 className="text-4xl md:text-5xl font-bold tracking-tight mt-6 text-bd-text">
          Save what matters.{" "}
          <span className="text-bd-text-muted">Find it in seconds.</span>
        </h1>

        <p className="text-bd-text-muted mt-4 max-w-xl text-base leading-relaxed">
          Capture notes, bookmarks, and ideas in one fast workspace — search
          instantly, organize cleanly, and share any card with a single link.
        </p>

        <div className="flex items-center gap-3 mt-8">
          {user ? (
            <Link
              href="/dashboard"
              className="px-6 py-2.5 rounded-xl bg-bd-accent text-white font-medium hover:opacity-90 transition-opacity"
            >
              Go to your Dashboard →
            </Link>
          ) : (
            <>
              <Link
                href="/signup"
                className="px-6 py-2.5 rounded-xl bg-bd-accent text-white font-medium hover:opacity-90 transition-opacity"
              >
                Create free account
              </Link>
              <Link
                href="/login"
                className="px-6 py-2.5 rounded-xl border border-bd-border bg-bd-surface text-bd-text-muted hover:text-bd-text hover:bg-bd-surface-hover transition-colors"
              >
                Login
              </Link>
            </>
          )}
        </div>

        {/* Core features */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-16 w-full text-left">
          <div className="p-5 rounded-2xl border border-bd-border bg-bd-surface/75">
            <FileText className="w-5 h-5 text-bd-accent" />
            <h2 className="font-semibold text-sm mt-3 text-bd-text">
              Notes &amp; Ideas
            </h2>
            <p className="text-xs text-bd-text-muted mt-1.5 leading-relaxed">
              Jot down quick thoughts or long notes and edit them cleanly in one
              place.
            </p>
          </div>

          <div className="p-5 rounded-2xl border border-bd-border bg-bd-surface/75">
            <Link2 className="w-5 h-5 text-bd-accent" />
            <h2 className="font-semibold text-sm mt-3 text-bd-text">
              Smart Links
            </h2>
            <p className="text-xs text-bd-text-muted mt-1.5 leading-relaxed">
              Bookmark articles and tools with instant search, filtering, and
              sorting.
            </p>
          </div>

          <div className="p-5 rounded-2xl border border-bd-border bg-bd-surface/75">
            <Share2 className="w-5 h-5 text-bd-accent" />
            <h2 className="font-semibold text-sm mt-3 text-bd-text">
              One-Click Sharing
            </h2>
            <p className="text-xs text-bd-text-muted mt-1.5 leading-relaxed">
              Generate private read-only links for individual cards and revoke
              access anytime.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
