import { expect, test } from '@playwright/test';

const recipient = 'emexya@t-online.de';

test('Startseite, Shop und Kontakt sind erreichbar', async ({ page }) => {
  await page.goto('./home/');
  await expect(page.getByRole('heading', { name: /Besondere Stücke/ })).toBeVisible();
  await page.getByRole('link', { name: 'Produkte entdecken' }).click();
  await expect(page).toHaveURL(/\/shop\/?$/);
  await expect(page.getByRole('link', { name: 'Konfigurieren' })).toHaveCount(3);
  await page.goto('./impressum/');
  await expect(page.locator('main a[href^="mailto:"]')).toHaveAttribute('href', 'mailto:' + recipient);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(await page.evaluate(() => innerWidth));
});

for (const [product, total] of [['mawashi-germany', '65,97'], ['budo', '46,00']]) {
  test(product + ' sammelt mehrere Gürtel und berechnet die Summe', async ({ page }) => {
    await page.goto('./shop/' + product + '/');
    const form = page.locator('#product-order');
    await form.getByRole('button', { name: /Weiter zu den Kontaktdaten/ }).click();
    await expect(form.getByRole('heading', { name: /Schritt 1/ })).toBeVisible();
    await form.getByRole('button', { name: /Weiteren Gürtel hinzufügen/ }).click();
    const rows = form.locator('fieldset');
    await rows.nth(0).getByLabel('Farbe').selectOption({ label: 'Orange' });
    await rows.nth(0).getByLabel('Länge').selectOption({ label: '260 cm' });
    await rows.nth(1).getByLabel('Farbe').selectOption({ label: 'Blau' });
    await rows.nth(1).getByLabel('Länge').selectOption({ label: '280 cm' });
    await rows.nth(1).getByLabel('Stückzahl').fill('2');
    if (product === 'budo') await rows.nth(1).getByLabel('Stick 1').fill('Ä & Co');
    await form.getByRole('button', { name: /Weiter zu den Kontaktdaten/ }).click();
    await form.getByRole('button', { name: 'Zurück' }).click();
    await expect(rows.nth(1).getByLabel('Farbe')).toHaveValue('Blau');
    await form.getByRole('button', { name: /Weiter zu den Kontaktdaten/ }).click();
    await form.getByLabel('Vor- und Nachname').fill('Test Kunde');
    await form.getByLabel('E-Mail-Adresse').fill('test@example.invalid');
    await form.getByLabel('Straße und Hausnummer').fill('Teststraße 1');
    await form.getByLabel('PLZ').fill('93474');
    await form.getByLabel('Ort').fill('Arrach');
    await form.getByLabel('Land').fill('Österreich');
    await form.getByRole('button', { name: /Weiter zur Übersicht/ }).click();
    await expect(form.getByText(/1 × Orange, 260 cm/)).toBeVisible();
    await expect(form.getByText(/2 × Blau, 280 cm/)).toBeVisible();
    await expect(form.locator('#product-total')).toContainText(total);
    await expect(form.getByText('Versand nach Österreich auf Anfrage.')).toBeVisible();
    await expect(form.getByRole('button', { name: /Bestellanfrage per E-Mail öffnen/ })).toBeEnabled();
  });
}

test('Kuscheldecke berechnet die Menge', async ({ page }) => {
  await page.goto('./shop/kuscheldecke/');
  await page.getByLabel('Stückzahl').fill('2');
  await expect(page.locator('#blanket-total')).toContainText('79,98');
});

test('Stickanfrage zeigt die eingegebenen Angaben zur Prüfung', async ({ page }) => {
  await page.goto('./stickanfrage/');
  const form = page.locator('#embroidery-wizard');
  await form.getByRole('button', { name: /Weiter zum Stickwunsch/ }).click();
  await expect(page.locator('#wizard-step-status')).toHaveText('Schritt 1 von 3');
  await form.locator('[name="textil"]').selectOption({ index: 1 });
  await form.getByRole('button', { name: /Weiter zum Stickwunsch/ }).click();
  await form.locator('[name="stickart"]').selectOption({ index: 1 });
  await form.locator('[name="beschreibung"]').fill('Vereinslogo in Gold');
  await form.getByRole('button', { name: /Weiter zu Ihren Kontaktdaten/ }).click();
  await expect(page.locator('#wizard-step-status')).toHaveText('Schritt 3 von 3');
  await expect(form.locator('[data-summary="beschreibung"]')).toHaveText('Vereinslogo in Gold');
  await expect(page.locator('.wizard-shell')).toHaveAttribute('data-email', recipient);
});
