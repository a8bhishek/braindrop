import { CardItem } from "@/components/dashboard/CardItem";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { CardType } from "@/generated/prisma/enums";

export default async function Dashboard({
  searchParams,
}: {
  searchParams: Promise<{ type?: string }>;
}) {
  const { type } = await searchParams;
  const user = await getCurrentUser();

  const validTypes = Object.values(CardType);
  const filterType = validTypes.includes(type as CardType)
    ? (type as CardType)
    : undefined;

  const cards = await prisma.card.findMany({
    where: { userId: user?.id, type: filterType },
    orderBy: { createdAt: "desc" },
  });

  if (cards.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-64 border border-dashed border-neutral-800 rounded-xl text-neutral-500">
        <p className="text-base font-medium">No cards yet</p>
        <p className="text-sm">
          Click `+ Add` in the top bar to create your first note or link.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4">
      {cards.map((card) => (
        <CardItem key={card.id} card={card} />
      ))}
    </div>
  );
}
