<p align="left">
  <img src="public/truehijri-logo.svg" width="72" height="72" alt="TrueHijri Logo" />
</p>

# TrueHijri Demo Web App (MIT)

Interactive web app showcasing **TrueHijri** — the Sunnah moon-sighting Hijri calendar API.

## Why TrueHijri?

Other Hijri services rely on calculated tables and force users to manually adjust day offsets. **TrueHijri** pulls verified crescent announcements directly from official regional moonsighting committees so masajid, apps, and Muslim businesses stay accurate automatically.

## Features

- **Multi-Committee Explorer:** Side-by-side live comparison across **16 regional committees** (Chicago, Toronto, UK New Crescent Society, UK Wifaqul Ulama, Palestine Dar al-Ifta, Pakistan MORA Ruet-e-Hilal, Indonesia Kemenag/MABIMS, Australia, and Saudi Umm al-Qura reference), highlighting live `-1d` / `-2d` divergences.
- **Embeddable Hijri Widget Builder:** Copy-paste zero-offset widget snippet with light & dark themes.
- **Business Historical Converter & Usage Meter:** Batch-convert invoices, payroll, and zakat ledgers against multi-year verified sighting archives with simulated per-query metering.
- **Google-SDK-Style Multi-Language Docs & Live Playground:** Ready-to-copy snippets for **TypeScript, Python, Java, Go, C#, and cURL** across both Free OSS Core and Premium API tiers.
- **Admin Override & Audit Trail:** Protected manual override workflow with full audit history.
- **Full Light & Dark Mode.**

## Related Repositories

- Open-Source Core (MIT): [`Aeronaut101/truehijri-core`](https://github.com/Aeronaut101/truehijri-core)

## Supported `source` Identifiers

Pass any exact slug below as `?source=<slug>` (GET) or `"source": "<slug>"` (POST):

| `source` Slug | Committee / Authority | Region | Tier |
| :--- | :--- | :--- | :--- |
| `chicago-hilal` | Chicago Hilal Committee | North America (US) | **Free OSS** |
| `umm-al-qura` | Umm al-Qura (Reference Baseline) | Saudi Arabia | **Free OSS** |
| `toronto-hilal` | Hilal Committee of Metropolitan Toronto | Canada | Premium |
| `new-crescent-uk` | New Crescent Society | United Kingdom | Premium |
| `wifaqul-ulama-uk` | Wifaqul Ulama UK | United Kingdom | Premium |
| `moonsighting-australia` | Moonsighting Australia | Australia | Premium |
| `indonesia-bmkg` | Kemenag RI / BMKG (MABIMS) | Indonesia / SE Asia | Premium |
| `pakistan-ruet` | Central Ruet-e-Hilal Committee (MORA) | Pakistan | Premium |
| `palestine-darifta` | Dar al-Ifta al-Filastiniyah | Palestine / Jerusalem | Premium |
| `morocco-habous` | Ministry of Habous & Islamic Affairs | Morocco (Africa) | Premium |
| `south-africa-wifaq` | Wifaqul Ulama South Africa | South Africa (Africa) | Premium |
| `germany-zmd` | Zentralrat der Muslime (islam.de) | Germany / Central Europe | Premium |
| `chc-usa` | Central Hilal Committee of North America | United States | Premium |
| `egypt-darifta` | Dar al-Ifta al-Misriyyah | Egypt (Africa) | Premium |
| `jordan-aliftaa` | General Iftaa Department | Jordan (Middle East) | Premium |
| `malaysia-jakim` | JAKIM e-Solat Official Calendar | Malaysia (SE Asia) | Premium |

## Developer Documentation

Interactive multi-language API documentation (TypeScript, Python, Java, Go, C#, cURL) and a live playground are built directly into the [TrueHijri Demo Web App](https://github.com/Aeronaut101/truehijri-demo-web) at `/docs` (and automatically load on any `developers.<your-domain>` custom subdomain once deployed).

## License

MIT — Built for the **BuildGood** hackathon.
