import Link from "next/link";
import { redirect } from "next/navigation";
import BrandIcon from "@/components/BrandIcon";
import ThemeToggleButton from "@/components/ThemeToggleButton";
import { getCurrentUser } from "@/lib/auth";

export default async function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();

  if (user) {
    redirect("/dashboard");
  }

  return (
    <div className="min-h-screen flex flex-col bg-bd-editor text-bd-text">
      <header className="h-14 border-b border-bd-border px-6 flex items-center justify-between bg-bd-editor/90 backdrop-blur-xs">
        <Link href="/" className="flex items-center gap-2">
          <BrandIcon className="w-5 h-5 text-bd-accent shrink-0" />
          <span className="font-semibold tracking-tight text-sm text-bd-text">
            BrainDrop
          </span>
        </Link>

        <ThemeToggleButton />
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-10">
        {children}
      </main>
    </div>
  );
}
