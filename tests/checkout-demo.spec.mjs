import { expect, test } from '@playwright/test';

test('gemischter Warenkorb bis zur Testbestellnummer', async ({ page }) => {
  test.skip(process.env.PUBLIC_CHECKOUT_DEMO !== 'true');
  const unexpectedRequests = [];
  await page.route('**/*', route => {
    const request = route.request();
    if (new URL(request.url()).hostname === '127.0.0.1' && request.method() === 'GET') return route.continue();
    unexpectedRequests.push(request.method() + ' ' + request.url());
    return route.abort();
  });
  await page.goto('./shop/warenkorb/');
  await expect(page.getByRole('button', { name: 'Weiter zu den Lieferdaten' })).toBeDisabled();
  for (const [product, color] of [['mawashi-germany', 'Orange'], ['budo', 'Schwarz']]) {
    await page.goto('./shop/' + product + '/');
    await page.getByLabel('Farbe').selectOption({ label: color });
    await page.getByLabel('Länge').selectOption({ label: '260 cm' });
    if (product === 'budo') await page.getByLabel('Stick 1').fill('Test');
    await page.getByRole('button', { name: 'In den Warenkorb' }).click();
    await expect(page.getByRole('heading', { name: 'Warenkorb', exact: true })).toBeVisible();
  }
  await expect(page.locator('[data-total]')).toContainText('46,18');
  await expect(page.getByRole('link', { name: 'Warenkorb, 2 Artikel', exact: true })).toBeVisible();
  const quantity = page.getByLabel('Menge BUDO-Gürtel Schwarz');
  await quantity.fill('2');
  await quantity.press('Tab');
  await expect(page.getByRole('link', { name: 'Warenkorb, 3 Artikel', exact: true })).toBeVisible();
  await quantity.fill('1');
  await quantity.press('Tab');
  await expect(page.getByRole('link', { name: 'Warenkorb, 2 Artikel', exact: true })).toBeVisible();
  await page.goto('./shop/kuscheldecke/');
  await expect(page).toHaveURL(/\/shop\/produkt\/kuscheldecke\/$/);
  await expect(page.getByText('Bestellanfrage per E-Mail öffnen')).toHaveCount(0);
  await page.getByLabel('Vollständiger Name für die Stickerei').fill('Test');
  await page.getByLabel('Geburtsdatum').fill('2020-01-02');
  await page.getByRole('button', { name: 'In den Warenkorb' }).click();
  await expect(page.locator('[data-total]')).toContainText('86,17');
  await page.getByRole('link', { name: 'Ändern', exact: true }).click();
  await expect(page.getByLabel('Geburtsdatum')).toHaveValue('2020-01-02');
  await expect(page.getByLabel('Vollständiger Name für die Stickerei')).toHaveValue('Test');
  await page.getByLabel('Geburtsdatum').fill('2020-02-03');
  await page.getByLabel('Wunschtext').fill('Hallo Welt');
  await page.getByRole('button', { name: 'Änderungen speichern' }).click();
  await expect(page.locator('[data-lines] article')).toHaveCount(3);
  await expect(page.locator('[data-lines]')).toContainText('2020-02-03 · Hallo Welt');
  await expect(page.locator('[data-total]')).toContainText('86,17');
  await page.getByRole('button', { name: 'Weiter zu den Lieferdaten' }).click();
  await page.getByRole('button', { name: 'Weiter zur Übersicht' }).click();
  await expect(page.getByRole('heading', { name: 'Lieferdaten', exact: true })).toBeVisible();
  for (const [label, value] of [['Vor- und Nachname','Test Kunde'],['E-Mail-Adresse','test@example.invalid'],['Straße und Hausnummer','Testweg 1'],['PLZ','93474'],['Ort','Arrach']]) {
    await page.getByLabel(label).fill(value);
  }
  await page.getByRole('button', { name: 'Weiter zur Übersicht' }).click();
  await expect(page.locator('[data-review] li')).toHaveCount(3);
  await expect(page.locator('[data-review] li').filter({ hasText: 'BUDO-Gürtel' })).toContainText('Schwarz');
  await expect(page.locator('[data-final-total]')).toContainText('86,17');
  await expect(page.locator('[data-shipping]')).toContainText('6,19');
  await expect(page.getByText('Lieferzeit: 7 Werktage ab Zahlungseingang.')).toBeVisible();
  await expect(page.getByText('Zahlung innerhalb von 14 Tagen.')).toBeVisible();
  await expect(page.getByText('Zahlungsart: Vorkasse per Überweisung')).toBeVisible();
  await page.getByRole('button', { name: 'Zahlungspflichtig bestellen', exact: true }).click();
  await expect(page.locator('[data-number]')).toContainText('DEMO-');
  const reference = (await page.locator('[data-number]').innerText()).match(/DEMO-[0-9A-F]{8}/)?.[0];
  expect(reference).toBeTruthy();
  await expect(page.locator('[data-bank-reference]')).toContainText('Verwendungszweck: ' + reference);
  await expect(page.getByRole('link', { name: 'Warenkorb, 0 Artikel', exact: true })).toBeVisible();
  expect(unexpectedRequests).toEqual([]);
});
