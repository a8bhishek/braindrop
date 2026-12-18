import { Suspense } from "react";
import { redirect } from "next/navigation";
import Sidebar, { type SidebarStats } from "@/components/dashboard/Sidebar";
import { getCurrentUser } from "@/lib/auth";
import { CARD_STATUS_FILTERS } from "@/lib/card-status";
import { prisma } from "@/lib/prisma";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  const [
    tags,
    typeGroups,
    inboxCount,
    draftsCount,
    sharedCount,
    failedCount,
  ] = await Promise.all([
    prisma.tag.findMany({
      where: {
        userId: user.id,
        cards: { some: { type: { in: ["NOTE", "LINK"] } } },
      },
      select: {
        id: true,
        name: true,
        _count: {
          select: {
            cards: {
              where: { type: { in: ["NOTE", "LINK"] } },
            },
          },
        },
      },
      orderBy: [{ cards: { _count: "desc" } }, { name: "asc" }],
    }),
    prisma.card.groupBy({
      by: ["type"],
      where: { userId: user.id, type: { in: ["NOTE", "LINK"] } },
      _count: { _all: true },
    }),
    prisma.card.count({
      where: {
        userId: user.id,
        type: { in: ["NOTE", "LINK"] },
        ...CARD_STATUS_FILTERS.inbox,
      },
    }),
    prisma.card.count({
      where: { userId: user.id, ...CARD_STATUS_FILTERS.drafts },
    }),
    prisma.card.count({
      where: {
        userId: user.id,
        type: { in: ["NOTE", "LINK"] },
        ...CARD_STATUS_FILTERS.shared,
      },
    }),
    prisma.card.count({
      where: {
        userId: user.id,
        type: { in: ["NOTE", "LINK"] },
        ...CARD_STATUS_FILTERS.failed,
      },
    }),
  ]);

  const countsByType = new Map(
    typeGroups.map((group) => [group.type, group._count._all]),
  );

  const note = countsByType.get("NOTE") ?? 0;
  const link = countsByType.get("LINK") ?? 0;

  const stats: SidebarStats = {
    all: note + link,
    note,
    link,
    inbox: inboxCount,
    drafts: draftsCount,
    shared: sharedCount,
    failed: failedCount,
  };

  return (
    <div className="flex h-screen overflow-hidden bg-bd-editor text-bd-text">
      <Suspense fallback={null}>
        <Sidebar user={user} tags={tags} stats={stats} />
      </Suspense>
      <main className="flex flex-1 flex-col h-full overflow-hidden">
        {children}
      </main>
    </div>
  );
}
