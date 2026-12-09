import { getCurrentUser } from "@/lib/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import ProfileForm from "@/components/dashboard/ProfileForm";

export default async function ProfilePage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  return (
    <div className="max-w-xl mx-auto flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-white">Profile</h1>
          <p className="text-sm text-neutral-400 mt-1">
            Manage how your name appears in BrainDrop and on shared cards.
          </p>
        </div>
        <Link
          href="/dashboard"
          className="text-xs text-neutral-400 hover:text-white"
        >
          ← Back to cards
        </Link>
      </div>

      <ProfileForm user={user} />
    </div>
  );
}
