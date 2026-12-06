import { business } from "./business";

export const withdrawalTerms = [
  "Für widerrufbare Waren kannst du den Vertrag innerhalb von 14 Tagen ohne Angabe von Gründen widerrufen. Die Frist beginnt, wenn du oder ein von dir benannter Dritter, der nicht Beförderer ist, die Ware erhalten hat. Bei getrennt gelieferten Waren einer einheitlichen Bestellung zählt der Erhalt der letzten Ware.",
  `Erkläre deinen Widerruf eindeutig gegenüber ${business.owner}, ${business.street}, ${business.city}, Deutschland, E-Mail: ${business.email}. Du kannst dafür die elektronische Widerrufsfunktion oder das Musterformular verwenden. Es genügt, wenn du die Erklärung vor Fristablauf absendest.`,
  "Wir erstatten die erhaltenen Zahlungen einschließlich der Kosten der günstigsten angebotenen Standardlieferung innerhalb von 14 Tagen nach Eingang des Widerrufs mit demselben Zahlungsmittel, sofern nichts anderes vereinbart wurde. Für die Erstattung fallen keine Gebühren an. Wir können die Rückzahlung zurückhalten, bis die Ware bei uns eingegangen ist oder du den Versand nachgewiesen hast, je nachdem, was früher eintritt.",
  "Sende die Ware spätestens 14 Tage nach deinem Widerruf an die oben genannte Anschrift zurück. Rechtzeitiges Absenden genügt. Du trägst die unmittelbaren Rücksendekosten. Für einen Wertverlust musst du nur aufkommen, wenn er durch einen Umgang entstanden ist, der zur Prüfung von Beschaffenheit, Eigenschaften und Funktionsweise der Ware nicht erforderlich war.",
];

export const withdrawalForm = [
  `An ${business.owner}, ${business.street}, ${business.city}, Deutschland, ${business.email}`,
  "Hiermit widerrufe ich den Vertrag über den Kauf der folgenden Waren:",
  "Bestellt am / erhalten am:",
  "Name und Anschrift:",
  "Datum und Unterschrift (nur bei Mitteilung auf Papier):",
];
