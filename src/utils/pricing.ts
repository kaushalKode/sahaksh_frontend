import type { EventPricing } from "../types/api";

export function findApplicableCompetitionPackage(pricing: EventPricing[] | undefined, competitionIds: string[]) {
  if (!pricing || !competitionIds.length) return undefined;
  const selectedIds = new Set(competitionIds.map(String));
  return pricing
    .filter((item) => {
      const packageIds = item.competitionIds;
      if (
        item.chargeType !== "COMPETITION_PACKAGE" ||
        item.status === "INACTIVE" ||
        !packageIds ||
        packageIds.length < 2
      ) return false;
      return packageIds.every((id) => selectedIds.has(String(id)));
    })
    .sort((a, b) => (b.competitionIds?.length ?? 0) - (a.competitionIds?.length ?? 0))[0];
}
