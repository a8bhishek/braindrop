import { CardItem } from "@/components/dashboard/CardItem";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { CardType } from "@/generated/prisma/enums";
import PendingIngestPoller from "@/components/dashboard/PendingIngestPoller";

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

  const validTypes = Object.values(CardType);
  const filterType = validTypes.includes(type as CardType)
    ? (type as CardType)
    : undefined;

  const cards = await prisma.card.findMany({
    where: {
      userId: user?.id,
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
  });

  if (cards.length === 0) {
    return (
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
    );
  }

  const hasPending = cards.some(
    (card) => card.ingestStatus === "PENDING" || card.aiStatus === "PENDING",
  );

  return (
    <>
      <PendingIngestPoller hasPending={hasPending} />
      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {cards.map((card) => (
          <CardItem key={card.id} card={card} />
        ))}
      </div>
    </>
  );
}
