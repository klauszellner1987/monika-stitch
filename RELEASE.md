# Änderungen und Veröffentlichung

1. Für jede Änderung einen Branch `feature/…` oder `fix/…` vom Integrationsstand anlegen. Bis `main` auf den aktuellen Website-Stand gebracht wurde, ist das `layout-main`.
2. Einen Pull Request öffnen. Der Check **Website E2E / browser-tests** baut die Seite und testet die wichtigsten Abläufe in Desktop-Chrome und einer Handy-Emulation.
3. Änderungen nach grünen Tests und Sichtprüfung zusammenführen. Ein fehlgeschlagener Test liefert einen Bericht unter GitHub Actions → Artifacts.
4. Die Produktion unter monika-stitch.de läuft auf Firebase Hosting. Nach Freigabe aus diesem Repository mit `firebase deploy --only hosting --project monika-stitch-website` veröffentlichen. Die eingecheckte Firebase-Konfiguration führt zuerst den vollständigen Checkout-Test aus und baut anschließend die Produktionsdateien separat. Ein fehlgeschlagener Test bricht das Deployment ab. Ältere manuelle Upload-Verzeichnisse nicht für Releases verwenden.

Lokaler Testlauf:

```sh
npm ci
npm ci --prefix tests
node tests/node_modules/playwright/cli.js install chromium
npm run build
node tests/node_modules/playwright/cli.js test --config tests/playwright.config.mjs
npm run test:checkout
```

Die Tests versenden keine E-Mails. Die Zustellung an das echte Postfach bleibt ein separater manueller Test.
