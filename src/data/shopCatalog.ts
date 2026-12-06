type Field = { key: string; label: string; required?: boolean; max?: number; type?: "date"; options?: string[]; surcharge?: number };
type Product = { name: string; href: string; price: number; demoWeight: number; fields: Field[] };

const colors = ["Weiß", "Orange", "Blau", "Gelb", "Grün", "Braun"];
const beltFields = (options: string[]): Field[] => [
  { key: "Farbe", label: "Farbe", options, required: true },
  { key: "Länge", label: "Länge", options: [200, 220, 240, 260, 280, 300, 320].map(n => n + " cm"), required: true },
];

export const catalog: Record<string, Product> = {
  mawashi: { name: "Mawashi Germany", href: "mawashi-germany", price: 2199, demoWeight: 300, fields: beltFields(colors) },
  budo: {
    name: "BUDO-Gürtel", href: "budo", price: 1000, demoWeight: 300,
    fields: [...beltFields([...colors, "Schwarz"]),
      { key: "Stick 1", label: "Stick 1 (optional)", max: 12, surcharge: 800 },
      { key: "Stick 2", label: "Stick 2 (optional)", max: 12, surcharge: 800 }],
  },
  kuscheldecke: {
    name: "Personalisierte Kuscheldecke", href: "kuscheldecke", price: 3999, demoWeight: 700,
    fields: [
      { key: "Name für die Stickerei", label: "Vollständiger Name für die Stickerei", required: true, max: 100 },
      { key: "Geburtsdatum", label: "Geburtsdatum", required: true, type: "date" },
      { key: "Wunschtext", label: "Wunschtext (optional)", max: 160 },
    ],
  },
};

export const paymentMethods = {
  bankTransfer: { label: "Vorkasse per Überweisung", enabled: true },
  card: { label: "Kreditkarte", enabled: false },
  paypal: { label: "PayPal", enabled: false },
};
