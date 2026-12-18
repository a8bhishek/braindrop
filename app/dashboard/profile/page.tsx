import { getCurrentUser } from "@/lib/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import ProfileForm from "@/components/dashboard/ProfileForm";

export default async function ProfilePage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  return (
    <div className="h-full overflow-y-auto p-6">
      <div className="max-w-xl mx-auto flex flex-col gap-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-semibold text-bd-text">Profile</h1>
            <p className="text-sm text-bd-text-muted mt-1">
              Manage how your name appears in BrainDrop and on shared cards.
            </p>
          </div>
          <Link
            href="/dashboard"
            className="text-xs text-bd-text-muted hover:text-bd-text"
          >
            ← Back to cards
          </Link>
        </div>

        <ProfileForm user={user} />
      </div>
    </div>
  );
}
