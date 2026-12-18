import type { Prisma } from "@/generated/prisma/client";

export const CARD_STATUS_FILTERS = {
  inbox: { tags: { none: {} } },
  drafts: {
    type: "NOTE",
    OR: [{ title: "Untitled" }, { content: null }, { content: "" }],
  },
  shared: { shareToken: { not: null } },
  failed: {
    OR: [{ ingestStatus: "FAILED" }, { aiStatus: "FAILED" }],
  },
} satisfies Record<string, Prisma.CardWhereInput>;

export type DashboardStatusFilter = keyof typeof CARD_STATUS_FILTERS;

export function getStatusWhere(
  status?: string,
): Prisma.CardWhereInput | undefined {
  if (!status) return undefined;
  if (Object.hasOwn(CARD_STATUS_FILTERS, status)) {
    return CARD_STATUS_FILTERS[status as DashboardStatusFilter];
  }
  return undefined;
}
