import { getCardStatusFlags } from "./card-utils";
import type { CardData } from "./types";

export default function CardStatusDots({ card }: { card: CardData }) {
  const { isDraft, isPending, isFailed } = getCardStatusFlags(card);

  if (!card.shareToken && !isDraft && !isPending && !isFailed) {
    return null;
  }

  return (
    <div className="flex items-center gap-1 shrink-0">
      {card.shareToken && (
        <span
          title="Shared publicly"
          className="w-1.5 h-1.5 rounded-full bg-emerald-400"
        />
      )}
      {isDraft && (
        <span title="Draft" className="w-1.5 h-1.5 rounded-full bg-yellow-400" />
      )}
      {isPending && (
        <span
          title="Processing..."
          className="w-1.5 h-1.5 rounded-full bg-amber-400"
        />
      )}
      {isFailed && (
        <span
          title="Needs attention"
          className="w-1.5 h-1.5 rounded-full bg-red-400"
        />
      )}
    </div>
  );
}
