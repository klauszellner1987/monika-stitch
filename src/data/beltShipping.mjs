// DHL Paket national, Online-Frankierung; Verpackung ist eine Schätzung.
export const beltWeight = 300;
export const packagingAllowance = 250;
const tiers = [[2000, 619], [5000, 769], [10000, 1049], [20000, 1899], [31500, 2399]];
export function estimateShipping(quantity, payment) {
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 999) return null;
  return estimateShippingByWeight(quantity * beltWeight, payment);
}
export function estimateShippingByWeight(grams, payment) {
  if (!Number.isFinite(grams) || grams <= 0) return null;
  const weight = grams + packagingAllowance;
  const tier = tiers.find(([limit]) => weight <= limit);
  return {weight, cents: tier && payment !== 'Nachnahme' ? tier[1] : null};
}
