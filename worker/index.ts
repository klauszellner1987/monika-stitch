import { withdrawalForm, withdrawalTerms } from "../src/data/withdrawal";
import type { Withdrawal } from "./withdrawals";
import { catalog } from "../src/data/shopCatalog";
import { estimateShippingByWeight } from "../src/data/beltShipping.mjs";

type Statement = {
  bind(...values: string[]): Statement;
  first<T>(): Promise<T | null>;
  run(): Promise<unknown>;
  all<T>(): Promise<{ results: T[] }>;
};

type Env = {
  DB: { prepare(sql: string): Statement };
  CHECKOUT_ORIGIN?: string;
  RESEND_API_KEY?: string;
  PAYMENT_IBAN?: string;
  ORDERS_ENABLED?: string;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function validateOrder(input: unknown) {
  if (!isRecord(input) || !Array.isArray(input.lines) || !input.lines.length || input.lines.length > 100) return null;
  if (!isRecord(input.address)) return null;

  const address: Record<string, string> = {};
  for (const [key, max] of Object.entries({ Name: 100, "E-Mail": 254, Straße: 120, PLZ: 5, Ort: 100 })) {
    const raw = input.address[key];
    if (typeof raw !== "string" || !raw.trim() || raw.trim().length > max || /[\r\n]/.test(raw)) return null;
    address[key] = raw.trim();
  }
  if (!/^\d{5}$/.test(address.PLZ) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address["E-Mail"])) return null;

  let subtotal = 0;
  let weight = 0;
  const lines = [];
  for (const line of input.lines) {
    if (!isRecord(line) || typeof line.product !== "string" || !Object.hasOwn(catalog, line.product)) return null;
    if (typeof line.quantity !== "number" || !Number.isInteger(line.quantity) || line.quantity < 1 || line.quantity > 100 || !isRecord(line.options)) return null;
    const product = catalog[line.product];
    const options: Record<string, string> = {};
    let unitPrice = product.price;
    for (const field of product.fields) {
      const raw = line.options[field.key] ?? "";
      if (typeof raw !== "string") return null;
      const value = raw.trim();
      if (!value && !field.required) continue;
      if (!value || value.length > (field.max ?? 100) || (field.options && !field.options.includes(value))) return null;
      if (field.type === "date") {
        const date = new Date(value);
        if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || !Number.isFinite(date.valueOf()) || date.toISOString().slice(0, 10) !== value) return null;
      }
      options[field.key] = value;
      unitPrice += field.surcharge ?? 0;
    }
    weight += line.quantity * product.demoWeight;
    subtotal += line.quantity * unitPrice;
    lines.push({ product: line.product, name: product.name, quantity: line.quantity, options, unitPrice });
  }
  const shipping = estimateShippingByWeight(weight, "Vorkasse")?.cents;
  if (shipping == null || input.expectedTotal !== subtotal + shipping) return null;
  return { address, lines, subtotal, shipping, total: subtotal + shipping, country: "DE", payment: "bank-transfer" };
}

const money = new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR" });
const merchant = "emexya@t-online.de";

async function notify(env: Env, id: string, order: NonNullable<ReturnType<typeof validateOrder>>) {
  const reference = id.toUpperCase();
  const summary = order.lines.map(line =>
    `${line.quantity} × ${line.name} · ${Object.values(line.options).join(" · ")} · ${money.format(line.quantity * line.unitPrice / 100)}`
  ).join("\n");
  const totals = `Versand: ${money.format(order.shipping / 100)}\nGesamt: ${money.format(order.total / 100)}`;
  const messages = [
    {
      to: order.address["E-Mail"],
      subject: `Bestellbestätigung ${reference}`,
      text: `Hallo ${order.address.Name},\n\nvielen Dank für deine Bestellung.\n\n${summary}\n${totals}\n\nBitte überweise den Gesamtbetrag innerhalb von 14 Tagen.\nKontoinhaberin: Monika Marklowski\nIBAN: ${env.PAYMENT_IBAN}\nVerwendungszweck: ${reference}\nLieferzeit: 7 Werktage ab Zahlungseingang.\n\n${withdrawalTerms.join("\n\n")}\n\nMusterformular:\n${withdrawalForm.join("\n")}\n\nWiderrufsfunktion: https://monika-stitch.de/shop/widerruf/`,
      kind: "customer",
    },
    {
      to: merchant,
      subject: `Neue Vorkassebestellung ${reference}`,
      text: `${summary}\n${totals}\n\nLieferdaten:\n${Object.values(order.address).join("\n")}\nDeutschland`,
      kind: "merchant",
    },
  ];
  for (const { kind, ...message } of messages) {
    try {
      const status = await env.DB.prepare("SELECT sent_at FROM order_mail WHERE order_id = ? AND kind = ? AND EXISTS (SELECT 1 FROM orders WHERE id = order_mail.order_id AND created_at > datetime('now', '-23 hours'))").bind(id, kind).first<{ sent_at: string | null }>();
      if (!status || status.sent_at) continue;
      const result = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${env.RESEND_API_KEY}`,
          "Content-Type": "application/json",
          "Idempotency-Key": `order/${id}/${kind}`,
        },
        body: JSON.stringify({ ...message, from: "Monika Stitch <bestellung@mail.monika-stitch.de>", reply_to: merchant }),
        signal: AbortSignal.timeout(8000),
      });
      if (result.ok) {
        await env.DB.prepare("UPDATE order_mail SET sent_at = CURRENT_TIMESTAMP WHERE order_id = ? AND kind = ?").bind(id, kind).run();
      }
    } catch {
      // The order and its pending notification remain in D1.
    }
  }
}

async function notifyWithdrawal(env: Env, row: Withdrawal) {
  const date = new Intl.DateTimeFormat("de-DE", {
    dateStyle: "long", timeStyle: "long", timeZone: "Europe/Berlin",
  }).format(new Date(row.received_at));
  const content = `Widerruf eingegangen am ${date}\nName: ${row.name}\nVertrag oder widerrufener Teil: ${row.reference}\nE-Mail: ${row.email}`;
  for (const kind of ["customer", "merchant"] as const) {
    const column = kind === "customer" ? "customer_sent_at" : "merchant_sent_at";
    if (row[column]) continue;
    try {
      const result = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${env.RESEND_API_KEY}`,
          "Content-Type": "application/json",
          "Idempotency-Key": `withdrawal/${row.id}/${kind}`,
        },
        body: JSON.stringify({
          to: kind === "customer" ? row.email : merchant,
          from: "Monika Stitch <bestellung@mail.monika-stitch.de>",
          reply_to: merchant,
          subject: kind === "customer" ? "Eingangsbestätigung deines Widerrufs" : "Widerruf eingegangen",
          text: content,
        }),
        signal: AbortSignal.timeout(8000),
      });
      if (result.ok) await env.DB.prepare(`UPDATE withdrawals SET ${column} = CURRENT_TIMESTAMP WHERE id = ?`).bind(row.id).run();
    } catch {
      // The scheduled job retries the pending confirmation.
    }
  }
}

async function submitWithdrawal(env: Env, id: string, input: unknown, headers: HeadersInit) {
  if (!isRecord(input)) return Response.json({ error: "withdrawal" }, { status: 422, headers });
  const { name, reference, email } = input;
  if (typeof name !== "string" || !name.trim() || name.length > 100 ||
      typeof reference !== "string" || !reference.trim() || reference.length > 500 ||
      typeof email !== "string" || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return Response.json({ error: "withdrawal" }, { status: 422, headers });
  }
  try {
    await env.DB.prepare("INSERT INTO withdrawals (id, name, reference, email) VALUES (?, ?, ?, ?) ON CONFLICT(id) DO NOTHING")
      .bind(id, name.trim(), reference.trim(), email).run();
    const row = await env.DB.prepare("SELECT * FROM withdrawals WHERE id = ?").bind(id).first<Withdrawal>();
    if (!row) return Response.json({ error: "storage" }, { status: 503, headers });
    if (row.name !== name.trim() || row.reference !== reference.trim() || row.email !== email) {
      return Response.json({ error: "idempotency_conflict" }, { status: 409, headers });
    }
    await notifyWithdrawal(env, row);
    return Response.json({ receivedAt: row.received_at }, { headers });
  } catch {
    return Response.json({ error: "storage" }, { status: 503, headers });
  }
}

export default {
  async scheduled(_event: unknown, env: Env): Promise<void> {
    if (!env.RESEND_API_KEY) return;
    const withdrawals = await env.DB.prepare(
      "SELECT * FROM withdrawals WHERE received_at > strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-23 hours') AND (customer_sent_at IS NULL OR merchant_sent_at IS NULL) ORDER BY received_at LIMIT 20"
    ).all<Withdrawal>();
    for (const row of withdrawals.results) await notifyWithdrawal(env, row);
    if (env.ORDERS_ENABLED !== "true" || !env.PAYMENT_IBAN) return;
    const pending = await env.DB.prepare(
      "SELECT id, payload FROM orders WHERE created_at > datetime('now', '-23 hours') AND EXISTS (SELECT 1 FROM order_mail WHERE order_id = orders.id AND sent_at IS NULL) ORDER BY created_at LIMIT 20"
    ).all<{ id: string; payload: string }>();
    for (const { id, payload } of pending.results) {
      await notify(env, id, JSON.parse(payload));
    }
  },


  async fetch(request: Request, env: Env): Promise<Response> {
    const origin = request.headers.get("Origin");
    const headers = { "Cache-Control": "no-store", Vary: "Origin" };
    if (request.method === "GET" && new URL(request.url).pathname === "/health") {
      try {
        await env.DB.prepare("SELECT 1 FROM orders LIMIT 1").first();
        await env.DB.prepare("SELECT 1 FROM order_mail LIMIT 1").first();
        return Response.json({ status: "ok" }, { headers });
      } catch {
        return Response.json({ status: "unavailable" }, { status: 503, headers });
      }
    }
    const path = new URL(request.url).pathname;
    if (path !== "/orders" && path !== "/withdrawals") return Response.json({ error: "not_found" }, { status: 404, headers });
    if (!origin || origin !== env.CHECKOUT_ORIGIN) return Response.json({ error: "origin" }, { status: 403, headers });
    const cors = { ...headers, "Access-Control-Allow-Origin": origin, "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type, Idempotency-Key" };
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    if (request.method !== "POST") return Response.json({ error: "method" }, { status: 405, headers: cors });
    if (!env.RESEND_API_KEY || (path === "/orders" && (env.ORDERS_ENABLED !== "true" || !env.PAYMENT_IBAN))) {
      return Response.json({ error: "orders_disabled" }, { status: 503, headers: cors });
    }
    const id = request.headers.get("Idempotency-Key");
    if (!id || !/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(id)) return Response.json({ error: "idempotency_key" }, { status: 400, headers: cors });

    const body = await request.text();
    if (body.length > 64_000) return Response.json({ error: "size" }, { status: 413, headers: cors });
    let input: unknown;
    try {
      input = JSON.parse(body);
    } catch {
      return Response.json({ error: "json" }, { status: 400, headers: cors });
    }
    if (path === "/withdrawals") return submitWithdrawal(env, id, input, cors);
    const order = validateOrder(input);
    if (!order) return Response.json({ error: "order" }, { status: 422, headers: cors });
    const payload = JSON.stringify(order);
    try {
      await env.DB.prepare("INSERT INTO orders (id, payload) VALUES (?, ?) ON CONFLICT(id) DO NOTHING").bind(id, payload).run();
      const saved = await env.DB.prepare("SELECT payload FROM orders WHERE id = ?").bind(id).first<{ payload: string }>();
      if (!saved) return Response.json({ error: "storage" }, { status: 503, headers: cors });
      if (saved.payload !== payload) return Response.json({ error: "idempotency_conflict" }, { status: 409, headers: cors });
      for (const kind of ["customer", "merchant"]) {
        await env.DB.prepare("INSERT INTO order_mail (order_id, kind) VALUES (?, ?) ON CONFLICT DO NOTHING").bind(id, kind).run();
      }
      await notify(env, id, order);
      return Response.json({ reference: id.toUpperCase(), total: order.total }, { headers: cors });
    } catch {
      return Response.json({ error: "storage" }, { status: 503, headers: cors });
    }
  },
};
