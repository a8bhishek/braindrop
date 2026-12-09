import { getCurrentUser } from "@/lib/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import PasswordForm from "@/components/dashboard/PasswordForm";

export default async function SettingsPage() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  return (
    <div className="max-w-xl mx-auto flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-white">Settings</h1>
          <p className="text-sm text-neutral-400 mt-1">
            Manage your account security and preferences.
          </p>
        </div>
        <Link
          href="/dashboard"
          className="text-xs text-neutral-400 hover:text-white"
        >
          ← Back to cards
        </Link>
      </div>

      <PasswordForm />
    </div>
  );
}
