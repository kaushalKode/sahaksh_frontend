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

export function checkoutPriceBreakdown(input: {
  originalSubtotal: number;
  total: number;
  hasCoupon: boolean;
  discountAmount?: number;
}) {
  const originalSubtotal = Math.max(0, input.originalSubtotal);
  const total = Math.max(0, input.total);
  // The API order total is authoritative. When a response omits the discount
  // amount, recover it from the configured 18% GST and the original subtotal.
  const inferredDiscount = input.hasCoupon
    ? Math.max(0, originalSubtotal - total / 1.18)
    : 0;
  const discount = Math.min(originalSubtotal, Math.max(0, input.discountAmount ?? inferredDiscount));
  const taxableSubtotal = Math.max(0, originalSubtotal - discount);
  return {
    originalSubtotal,
    discount,
    taxableSubtotal,
    gst: Math.max(0, total - taxableSubtotal),
    total,
  };
}
