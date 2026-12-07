# hilal-demo-web

Interactive React 19 + Vite + Tailwind CSS v4 demo web app for the **Hilal Sighting API**.

## Tabs Included
1. **Committee Explorer** — Compare live verified Hijri dates across regional committees, view real day divergence vs. Umm al-Qura, and inspect per-committee 29th-night polling windows.
2. **Embeddable Hijri Widget** — Customize theme, source, and calculated reference toggle, and copy a drop-in HTML/JS embed snippet.
3. **Business Historical Converter & Metering Hub** — Batch-convert historical Gregorian invoices/payroll/zakat dates to verified committee Hijri dates, browse multi-year archives, mint API keys, and inspect simulated per-query usage.
4. **Interactive API Docs & Playground** — Test both Open-Source (`/api/oss/v1/*`) and Cloud (`/api/v1/*`) endpoints live.

## Run Locally
```bash
npm install
API_ORIGIN=http://localhost:8080 npm run dev
```
