import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import PendingIngestPoller from "@/components/dashboard/PendingIngestPoller";
import DashboardWorkspace from "@/components/dashboard/DashboardWorkspace";
import { getStatusWhere } from "@/lib/card-status";
import { semanticSearchCardIds } from "@/lib/embeddings";

export const maxDuration = 60;

function getHybridScore(
  card: {
    id: string;
    title: string;
    content: string | null;
    link: string | null;
    extractedText: string | null;
    aiSummary: string | null;
    tags: { id: string; name: string }[];
  },
  query: string,
  similarityById: Map<string, number>,
): number {
  const qLower = query.toLowerCase();
  const keywordHit =
    card.title.toLowerCase().includes(qLower) ||
    card.content?.toLowerCase().includes(qLower) ||
    card.aiSummary?.toLowerCase().includes(qLower) ||
    card.extractedText?.toLowerCase().includes(qLower) ||
    card.link?.toLowerCase().includes(qLower) ||
    card.tags.some((t) => t.name.toLowerCase().includes(qLower))
      ? 1
      : 0;

  return keywordHit + (similarityById.get(card.id) ?? 0);
}

export default async function Dashboard({
  searchParams,
}: {
  searchParams: Promise<{
    type?: string;
    q?: string;
    sort?: string;
    tag?: string;
    status?: string;
    card?: string;
    new?: string;
  }>;
}) {
  const {
    type,
    q,
    sort,
    tag,
    status,
    card: cardParam,
    new: newParam,
  } = await searchParams;
  const trimmedQ = q?.trim();
  const trimmedTag = tag?.trim().toLowerCase();

  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const filterType: "NOTE" | "LINK" | undefined =
    type === "NOTE" || type === "LINK" ? type : undefined;

  const statusWhere = getStatusWhere(status);

  const semanticHits = trimmedQ
    ? await semanticSearchCardIds(user.id, trimmedQ)
    : [];
  const similarityById = new Map(
    semanticHits.map((hit) => [hit.cardId, hit.similarity]),
  );
  const semanticIds = semanticHits.map((hit) => hit.cardId);

  const [cards, unindexedCount] = await Promise.all([
    prisma.card.findMany({
      where: {
        userId: user.id,
        type: filterType ?? { in: ["NOTE", "LINK"] },
        ...(trimmedTag ? { tags: { some: { name: trimmedTag } } } : {}),
        AND: [
          ...(statusWhere ? [statusWhere] : []),
          ...(trimmedQ
            ? [
                {
                  OR: [
                    {
                      title: { contains: trimmedQ, mode: "insensitive" as const },
                    },
                    {
                      content: {
                        contains: trimmedQ,
                        mode: "insensitive" as const,
                      },
                    },
                    {
                      link: { contains: trimmedQ, mode: "insensitive" as const },
                    },
                    {
                      extractedText: {
                        contains: trimmedQ,
                        mode: "insensitive" as const,
                      },
                    },
                    {
                      aiSummary: {
                        contains: trimmedQ,
                        mode: "insensitive" as const,
                      },
                    },
                    {
                      tags: {
                        some: {
                          name: {
                            contains: trimmedQ,
                            mode: "insensitive" as const,
                          },
                        },
                      },
                    },
                    ...(semanticIds.length > 0
                      ? [{ id: { in: semanticIds } }]
                      : []),
                  ],
                },
              ]
            : []),
        ],
      },
      include: {
        tags: {
          select: { id: true, name: true },
          orderBy: { name: "asc" },
        },
      },
      orderBy: { createdAt: sort === "asc" ? "asc" : "desc" },
    }),
    prisma.card.count({
      where: {
        userId: user.id,
        chunks: { none: {} },
        OR: [{ type: "NOTE" }, { type: "LINK", ingestStatus: "READY" }],
      },
    }),
  ]);

  const sortedCards =
    trimmedQ && sort !== "asc"
      ? [...cards].sort(
          (a, b) =>
            getHybridScore(b, trimmedQ, similarityById) -
            getHybridScore(a, trimmedQ, similarityById),
        )
      : cards;

  const hasPending = sortedCards.some(
    (card) => card.ingestStatus === "PENDING" || card.aiStatus === "PENDING",
  );

  const draftType = newParam === "LINK" ? "LINK" : null;

  const explicitCard = cardParam
    ? sortedCards.find((c) => c.id === cardParam) ?? null
    : null;
  const showOverview = !filterType && !explicitCard && !draftType;
  const selectedCard = showOverview
    ? null
    : (explicitCard ?? sortedCards[0] ?? null);

  const emptyTitle = trimmedQ
    ? `No cards match "${trimmedQ}"`
    : trimmedTag
      ? `No cards tagged #${trimmedTag}`
      : status === "inbox"
        ? "Inbox is empty"
        : status === "drafts"
          ? "No drafts yet"
          : status === "shared"
            ? "No shared cards yet"
            : status === "failed"
              ? "Nothing needs attention"
              : filterType
                ? `No ${filterType.toLowerCase()} yet`
                : "No cards yet";

  const emptySubtitle = trimmedQ
    ? "Try a different keyword or clear the search."
    : "Click + Note above to create your first note or link.";

  return (
    <>
      <PendingIngestPoller hasPending={hasPending} />
      <Suspense fallback={null}>
        <DashboardWorkspace
          cards={sortedCards}
          selectedCard={selectedCard}
          hasExplicitCard={Boolean(explicitCard)}
          showOverview={showOverview}
          draftType={draftType}
          unindexedCount={unindexedCount}
          emptyTitle={emptyTitle}
          emptySubtitle={emptySubtitle}
          activeStatus={statusWhere ? status : undefined}
          activeTag={trimmedTag}
          activeQuery={trimmedQ}
        />
      </Suspense>
    </>
  );
}
