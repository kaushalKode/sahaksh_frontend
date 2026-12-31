import type { EventPricing } from "../types/api";

export function findExactCompetitionPackage(pricing: EventPricing[] | undefined, competitionIds: string[]) {
  if (!pricing || !competitionIds.length) return undefined;
  const selectedIds = [...competitionIds].map(String).sort();
  return pricing.find((item) => {
    if (item.chargeType !== "COMPETITION_PACKAGE" || item.status === "INACTIVE" || !item.competitionIds) return false;
    const packageIds = item.competitionIds.map(String).sort();
    return packageIds.length === selectedIds.length && packageIds.every((id, index) => id === selectedIds[index]);
  });
}
