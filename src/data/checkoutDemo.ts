import { catalog } from "./shopCatalog";
import { estimateShippingByWeight } from "./beltShipping.mjs";

export type CartLine = {
  id: string;
  product: string;
  quantity: number;
  options: Record<string, string>;
};

const key = "monika-stitch-demo-cart";
export function readCart(): CartLine[] {
  try {
    const stored = JSON.parse(sessionStorage.getItem(key) ?? "[]");
    return Array.isArray(stored) ? stored.filter(line => line && Object.hasOwn(catalog, line.product) && line.options && Number.isInteger(line.quantity) && line.quantity > 0) : [];
  }
  catch { return []; }
}
export function writeCart(lines: CartLine[]) {
  sessionStorage.setItem(key, JSON.stringify(lines));
  window.dispatchEvent(new Event("monika-cart-change"));
}
export function linePrice(line: CartLine) {
  const product = catalog[line.product];
  return line.quantity * (product.price + product.fields.reduce((sum, field) =>
    sum + (line.options[field.key] ? field.surcharge ?? 0 : 0), 0));
}
export function cartShipping(lines: CartLine[]) {
  return lines.length ? estimateShippingByWeight(lines.reduce((sum, line) => sum + line.quantity * catalog[line.product].demoWeight, 0), "Vorkasse")?.cents : null;
}
