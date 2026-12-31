import type { EventPricing } from "../types/api";

export function findApplicableCompetitionPackage(pricing: EventPricing[] | undefined, competitionIds: string[]) {
  if (!pricing || !competitionIds.length) return undefined;
  const selectedIds = new Set(competitionIds.map(String));
  return pricing
    .filter((item) =>
      item.chargeType === "COMPETITION_PACKAGE" &&
      item.status !== "INACTIVE" &&
      item.competitionIds?.length >= 2 &&
      item.competitionIds.every((id) => selectedIds.has(String(id))),
    )
    .sort((a, b) => (b.competitionIds?.length ?? 0) - (a.competitionIds?.length ?? 0))[0];
}
