import { expect, test } from '@playwright/test';

test('elektronischer Teilwiderruf mit Wiederholung nach Verbindungsfehler', async ({ page }) => {
  test.skip(process.env.PUBLIC_CHECKOUT_DEMO !== 'true');
  const submissions = [];
  await page.route('https://checkout-test.invalid/withdrawals', async route => {
    const headers = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'content-type,idempotency-key' };
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
    submissions.push({
      key: route.request().headers()['idempotency-key'],
      data: route.request().postDataJSON(),
    });
    if (submissions.length === 1) return route.fulfill({ status: 503, headers });
    return route.fulfill({ json: { receivedAt: '2026-12-06T12:00:00Z' }, headers });
  });

  await page.goto('./shop/widerruf/');
  await page.getByLabel('Vor- und Nachname').fill('Test Kunde');
  await page.getByLabel(/Bestellnummer/).fill('TEST-123, ein BUDO-Gürtel');
  await page.getByLabel(/E-Mail für die Eingangsbestätigung/).fill('test@example.invalid');
  const confirm = page.getByRole('button', { name: 'Widerruf bestätigen' });
  await confirm.click();
  await expect(page.getByRole('status')).toContainText('Der Eingang konnte nicht bestätigt werden');
  await confirm.click();
  await expect(page.getByRole('status')).toContainText('Dein Widerruf ist eingegangen');
  await expect(confirm).toBeDisabled();
  expect(submissions).toEqual([
    {
      key: expect.any(String),
      data: { name: 'Test Kunde', reference: 'TEST-123, ein BUDO-Gürtel', email: 'test@example.invalid' },
    },
    submissions[0],
  ]);
});
