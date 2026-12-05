# Änderungen und Veröffentlichung

1. Für jede Änderung einen Branch `feature/…` oder `fix/…` vom Integrationsstand anlegen. Bis `main` auf den aktuellen Website-Stand gebracht wurde, ist das `layout-main`.
2. Einen Pull Request öffnen. Der Check **Website E2E / browser-tests** baut die Seite und testet die wichtigsten Abläufe in Desktop-Chrome und einer Handy-Emulation.
3. Änderungen nach grünen Tests und Sichtprüfung zusammenführen. Ein fehlgeschlagener Test liefert einen Bericht unter GitHub Actions → Artifacts.
4. Die Produktion unter monika-stitch.de läuft auf Firebase Hosting. Vor einem Release den Domain-Build prüfen und die Freigabe einholen. Die vorhandene GitHub-Pages-Pipeline gehört zum alten Hosting und veröffentlicht nicht auf Firebase.

Lokaler Testlauf:

```sh
npm ci
npm ci --prefix tests
node tests/node_modules/playwright/cli.js install chromium
npm run build
node tests/node_modules/playwright/cli.js test --config tests/playwright.config.mjs
```

Die Tests versenden keine E-Mails. Die Zustellung an das echte Postfach bleibt ein separater manueller Test.
