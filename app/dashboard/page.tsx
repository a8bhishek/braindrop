import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function Dashboard() {
  const user = await getCurrentUser();

  const cards = await prisma.card.findMany({
    where: { userId: user?.id },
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
        <div
          key={card.id}
          className="flex flex-col justify-between aspect-square border border-neutral-500 rounded-xl p-4 bg-neutral-900 hover:border-neutral-400 transition-color"
        >
          <div>
            <span className="text-[10px] font-semibold tracking-wider uppercase px-2 py-0.5 rounded-full bg-neutral-800 text-neutral-400 border border-neutral-700">
              {card.type}
            </span>
            <h3 className="font-semibold text-base mt-2 truncate text-white">
              {card.title}
            </h3>
            {card.type === "NOTE" && card.content && (
              <p className="text-sm text-neutral-400 mt-2 line-clamp-4 whitespace-pre-wrap">
                {card.content}
              </p>
            )}
            {card.type === "LINK" && card.link && (
              <a
                href={card.link}
                target="_blank"
                rel="noreferrer"
                className="text-xs text-blue-400 hover:underline mt-2 block truncate"
              >
                {card.link}
              </a>
            )}
          </div>
          <div className="text-[10px] text-neutral-500 pt-2 border-t border-neutral-800">
            {new Date(card.createdAt).toLocaleDateString()}
          </div>
        </div>
      ))}
    </div>
  );
}
