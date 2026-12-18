import type { ReadonlyURLSearchParams } from "next/navigation";
import type { CardType } from "./types";

export function buildDashboardHref(
  searchParams: ReadonlyURLSearchParams | URLSearchParams,
  updates: Record<string, string | null>,
): string {
  const params = new URLSearchParams(searchParams.toString());
  for (const [key, value] of Object.entries(updates)) {
    if (value === null || value === "") {
      params.delete(key);
    } else {
      params.set(key, value);
    }
  }
  const qs = params.toString();
  return qs ? `/dashboard?${qs}` : "/dashboard";
}

export function buildCreatedCardHref(
  searchParams: ReadonlyURLSearchParams | URLSearchParams,
  cardId: string,
  createdType: CardType,
): string {
  const params = new URLSearchParams();
  const sort = searchParams.get("sort");
  if (sort === "asc") {
    params.set("sort", "asc");
  }
  const activeType = searchParams.get("type");
  if (activeType === createdType) {
    params.set("type", createdType);
  }
  params.set("card", cardId);
  return `/dashboard?${params.toString()}`;
}

export function buildClearDraftHref(
  searchParams: ReadonlyURLSearchParams | URLSearchParams,
): string {
  return buildDashboardHref(searchParams, { new: null });
}
