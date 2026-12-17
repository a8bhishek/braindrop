import { CardItem } from "@/components/dashboard/CardItem";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { CardType } from "@/generated/prisma/enums";
import PendingIngestPoller from "@/components/dashboard/PendingIngestPoller";
import { semanticSearchCardIds } from "@/lib/embeddings";
import ReindexBanner from "@/components/dashboard/ReindexBanner";
import { redirect } from "next/navigation";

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
  }>;
}) {
  const { type, q, sort, tag } = await searchParams;
  const trimmedQ = q?.trim();
  const trimmedTag = tag?.trim().toLowerCase();

  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const validTypes = Object.values(CardType);
  const filterType = validTypes.includes(type as CardType)
    ? (type as CardType)
    : undefined;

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
        type: filterType,
        ...(trimmedTag ? { tags: { some: { name: trimmedTag } } } : {}),
        ...(trimmedQ
          ? {
              OR: [
                { title: { contains: trimmedQ, mode: "insensitive" } },
                { content: { contains: trimmedQ, mode: "insensitive" } },
                { link: { contains: trimmedQ, mode: "insensitive" } },
                { extractedText: { contains: trimmedQ, mode: "insensitive" } },
                { aiSummary: { contains: trimmedQ, mode: "insensitive" } },
                {
                  tags: {
                    some: { name: { contains: trimmedQ, mode: "insensitive" } },
                  },
                },
                ...(semanticIds.length > 0
                  ? [{ id: { in: semanticIds } }]
                  : []),
              ],
            }
          : {}),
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

  return (
    <>
      <PendingIngestPoller hasPending={hasPending} />
      {unindexedCount > 0 && <ReindexBanner count={unindexedCount} />}

      {sortedCards.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-64 border border-dashed border-neutral-800 rounded-xl text-neutral-500">
          <p className="text-base font-medium">
            {trimmedQ
              ? `No cards match "${trimmedQ}"`
              : trimmedTag
                ? `No cards tagged #${trimmedTag}`
                : filterType
                  ? `No ${filterType.toLowerCase()} yet`
                  : "No cards yet"}
          </p>
          <p className="text-sm mt-1">
            {trimmedQ
              ? "Try a different keyword or clear the search."
              : "Click `+ Add` in the top bar to create your first note or link."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {sortedCards.map((card) => (
            <CardItem key={card.id} card={card} />
          ))}
        </div>
      )}
    </>
  );
}
