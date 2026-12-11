import Header from "@/components/dashboard/Header";
import Sidebar from "@/components/dashboard/Sidebar";
import { getCurrentUser } from "@/lib/auth";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { prisma } from "@/lib/prisma";

export default async function Dashboard({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }
  const tags = await prisma.tag.findMany({
    where: { userId: user.id },
    select: {
      id: true,
      name: true,
      _count: {
        select: { cards: true },
      },
    },
    orderBy: { name: "asc" },
  });

  return (
    <div className="flex h-screen overflow-hidden">
      <Suspense fallback={null}>
        <Sidebar user={user} tags={tags} />
      </Suspense>
      <div className="flex flex-1 flex-col h-full overflow-hidden">
        <Suspense fallback={null}>
          <Header />
        </Suspense>
        <div className="flex-1 p-6 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}
