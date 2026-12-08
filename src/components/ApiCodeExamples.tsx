import React, { useState } from "react";
import { Check, Copy, Terminal } from "lucide-react";

type TierMode = "free" | "paid";
type LangKey = "typescript" | "python" | "java" | "go" | "csharp" | "curl";
type PaidUseCase = "compare" | "batch";

const LANGUAGES: Array<{ id: LangKey; label: string }> = [
  { id: "typescript", label: "TypeScript / Node.js" },
  { id: "python", label: "Python" },
  { id: "java", label: "Java" },
  { id: "go", label: "Go" },
  { id: "csharp", label: "C# (.NET)" },
  { id: "curl", label: "cURL" },
];

function getSnippet(
  baseUrl: string,
  tier: TierMode,
  paidUseCase: PaidUseCase,
  lang: LangKey,
): { title: string; subtitle: string; code: string } {
  if (tier === "free") {
    const url = `${baseUrl}/api/oss/v1/current?source=chicago-hilal&includeCalculatedReference=true`;
    const title = "Free Open-Source Core — Live Committee Hijri Date (No API Key)";
    const subtitle =
      "Zero-database endpoint supporting chicago-hilal and umm-al-qura. Always returns fallbackUsed: false when a 29th-night sighting is pending.";

    switch (lang) {
      case "typescript":
        return {
          title,
          subtitle,
          code: `// TrueHijri Free OSS Core — Node.js 20+ / TypeScript (no API key required)
interface TrueHijriResponse {
  committeeName: string;
  hijriDate: { formatted: string; year: number; month: number; day: number } | null;
  fallbackUsed: boolean;
  monthStatus: { sightingStatus: string; next29thEvening: string | null };
}

const res = await fetch(
  "${url}"
);
const data = (await res.json()) as TrueHijriResponse;

if (!data.hijriDate) {
  console.log("Pending 29th-night sighting (no silent fallback)");
} else {
  console.log(\`\${data.committeeName}: \${data.hijriDate.formatted}\`);
}`,
        };
      case "python":
        return {
          title,
          subtitle,
          code: `# Free OSS Core — Python 3 (pip install requests)
import requests

resp = requests.get(
    "${baseUrl}/api/oss/v1/current",
    params={
        "source": "chicago-hilal",
        "includeCalculatedReference": "true",
    },
    timeout=10,
)
resp.raise_for_status()
data = resp.json()

if data["hijriDate"] is None:
    print("Pending 29th-night announcement (fallbackUsed:", data["fallbackUsed"], ")")
else:
    print(f"{data['committeeName']}: {data['hijriDate']['formatted']}")`,
        };
      case "java":
        return {
          title,
          subtitle,
          code: `// Free OSS Core — Java 11+ (java.net.http.HttpClient)
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;

public class TrueHijriFreeExample {
  public static void main(String[] args) throws Exception {
    HttpClient client = HttpClient.newHttpClient();
    HttpRequest request = HttpRequest.newBuilder()
        .uri(URI.create("${url}"))
        .GET()
        .build();

    HttpResponse<String> response = client.send(request, HttpResponse.BodyHandlers.ofString());
    System.out.println(response.body());
  }
}`,
        };
      case "go":
        return {
          title,
          subtitle,
          code: `// Free OSS Core — Go (net/http)
package main

import (
	"fmt"
	"io"
	"net/http"
)

func main() {
	resp, err := http.Get("${url}")
	if err != nil {
		panic(err)
	}
	defer resp.Body.Close()

	body, _ := io.ReadAll(resp.Body)
	fmt.Println(string(body))
}`,
        };
      case "csharp":
        return {
          title,
          subtitle,
          code: `// Free OSS Core — C# (.NET 8 HttpClient)
using System.Net.Http;

using var client = new HttpClient();
var json = await client.GetStringAsync(
    "${url}"
);
Console.WriteLine(json);`,
        };
      case "curl":
        return {
          title,
          subtitle,
          code: `# Free OSS Core — cURL (no API key required)
curl -s "${url}" | jq '{committee: .committeeName, hijri: .hijriDate.formatted, fallbackUsed}'`,
        };
    }
  }

  // PAID CLOUD TIER
  if (paidUseCase === "compare") {
    const url = `${baseUrl}/api/v1/live/compare?date=2026-12-07`;
    const title = "Paid Cloud API — Multi-Committee Live Comparison (9 Committees)";
    const subtitle =
      "Pass your X-API-Key header to compare all 9 committees (US, Canada, UK, Palestine, Pakistan, Indonesia, Australia, Saudi baseline) with divergence vs. Umm al-Qura.";

    switch (lang) {
      case "typescript":
        return {
          title,
          subtitle,
          code: `// Paid Cloud API — Compare all 9 regional committees
const res = await fetch("${url}", {
  headers: {
    "X-API-Key": process.env.TRUEHIJRI_API_KEY ?? "hl_demo_buildgood_2026",
  },
});
const { comparisons } = await res.json();

for (const c of comparisons) {
  console.log(
    \`\${c.source.padEnd(24)} -> \${c.hijriDate?.formatted ?? "PENDING"} (diff: \${c.calculatedReference?.dayDifference ?? 0}d)\`
  );
}`,
        };
      case "python":
        return {
          title,
          subtitle,
          code: `# Paid Cloud API — Compare all 9 regional committees
import os
import requests

resp = requests.get(
    "${baseUrl}/api/v1/live/compare",
    params={"date": "2026-12-07"},
    headers={"X-API-Key": os.getenv("TRUEHIJRI_API_KEY", "hl_demo_buildgood_2026")},
    timeout=10,
)
resp.raise_for_status()

for c in resp.json()["comparisons"]:
    hijri = c["hijriDate"]["formatted"] if c["hijriDate"] else "PENDING"
    print(f"{c['source']:24} -> {hijri}")`,
        };
      case "java":
        return {
          title,
          subtitle,
          code: `// Paid Cloud API — Java 11+ with X-API-Key authentication
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;

public class TrueHijriCloudCompare {
  public static void main(String[] args) throws Exception {
    String apiKey = System.getenv().getOrDefault("TRUEHIJRI_API_KEY", "hl_demo_buildgood_2026");
    HttpClient client = HttpClient.newHttpClient();
    HttpRequest request = HttpRequest.newBuilder()
        .uri(URI.create("${url}"))
        .header("X-API-Key", apiKey)
        .GET()
        .build();

    HttpResponse<String> response = client.send(request, HttpResponse.BodyHandlers.ofString());
    System.out.println(response.body());
  }
}`,
        };
      case "go":
        return {
          title,
          subtitle,
          code: `// Paid Cloud API — Go with X-API-Key header
package main

import (
	"fmt"
	"io"
	"net/http"
	"os"
)

func main() {
	apiKey := os.Getenv("TRUEHIJRI_API_KEY")
	if apiKey == "" {
		apiKey = "hl_demo_buildgood_2026"
	}
	req, _ := http.NewRequest("GET", "${url}", nil)
	req.Header.Set("X-API-Key", apiKey)

	resp, err := http.DefaultClient.Do(req)
	if err != nil {
		panic(err)
	}
	defer resp.Body.Close()

	body, _ := io.ReadAll(resp.Body)
	fmt.Println(string(body))
}`,
        };
      case "csharp":
        return {
          title,
          subtitle,
          code: `// Paid Cloud API — C# (.NET 8)
using System.Net.Http;

using var client = new HttpClient();
client.DefaultRequestHeaders.Add(
    "X-API-Key",
    Environment.GetEnvironmentVariable("TRUEHIJRI_API_KEY") ?? "hl_demo_buildgood_2026"
);
var json = await client.GetStringAsync("${url}");
Console.WriteLine(json);`,
        };
      case "curl":
        return {
          title,
          subtitle,
          code: `# Paid Cloud API — Compare all 9 committees
curl -s "${url}" \\
  -H "X-API-Key: hl_demo_buildgood_2026" \\
  | jq '.comparisons[] | {source, hijri: .hijriDate.formatted, diffVsUQ: .calculatedReference.dayDifference}'`,
        };
    }
  }

  // PAID: BATCH HISTORICAL CONVERTER
  const url = `${baseUrl}/api/v1/history/batch-convert`;
  const title = "Paid Cloud API — Batch Historical Business Ledger Conversion";
  const subtitle =
    "Convert up to 500 historical Gregorian dates (invoices, payroll, zakat) against a committee's verified PostgreSQL sighting archive in one metered call.";

  switch (lang) {
    case "typescript":
      return {
        title,
        subtitle,
        code: `// Paid Cloud API — Batch convert business ledger dates
const res = await fetch("${url}", {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    "X-API-Key": process.env.TRUEHIJRI_API_KEY ?? "hl_demo_buildgood_2026",
  },
  body: JSON.stringify({
    source: "pakistan-ruet",
    includeCalculatedReference: true,
    records: [
      { id: "INV-2026-1112", gregorianDate: "2026-11-12", label: "Zakat Ledger" },
      { id: "PAY-2026-1207", gregorianDate: "2026-12-07", label: "Monthly Payroll" },
    ],
  }),
});
const data = await res.json();
console.log("Billable units:", data.billableUnits, "Results:", data.results);`,
      };
    case "python":
      return {
        title,
        subtitle,
        code: `# Paid Cloud API — Batch historical conversion in Python
import os
import requests

payload = {
    "source": "palestine-darifta",
    "includeCalculatedReference": True,
    "records": [
        {"id": "INV-2026-1111", "gregorianDate": "2026-11-11", "label": "Invoice #1"},
        {"id": "PAY-2026-1012", "gregorianDate": "2026-10-12", "label": "Payroll Close"},
    ],
}

resp = requests.post(
    "${url}",
    headers={"X-API-Key": os.getenv("TRUEHIJRI_API_KEY", "hl_demo_buildgood_2026")},
    json=payload,
    timeout=15,
)
resp.raise_for_status()
print(resp.json())`,
      };
    case "java":
      return {
        title,
        subtitle,
        code: `// Paid Cloud API — Batch POST in Java 11+
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;

public class TrueHijriBatchConvert {
  public static void main(String[] args) throws Exception {
    String body = """
      {
        "source": "chicago-hilal",
        "includeCalculatedReference": true,
        "records": [
          { "id": "INV-2026-1111", "gregorianDate": "2026-11-11" },
          { "id": "EID-2025-0331", "gregorianDate": "2025-03-31" }
        ]
      }
      """;

    HttpRequest request = HttpRequest.newBuilder()
        .uri(URI.create("${url}"))
        .header("Content-Type", "application/json")
        .header("X-API-Key", "hl_demo_buildgood_2026")
        .POST(HttpRequest.BodyPublishers.ofString(body))
        .build();

    HttpResponse<String> response =
        HttpClient.newHttpClient().send(request, HttpResponse.BodyHandlers.ofString());
    System.out.println(response.body());
  }
}`,
      };
    case "go":
      return {
        title,
        subtitle,
        code: `// Paid Cloud API — Batch POST in Go
package main

import (
	"bytes"
	"fmt"
	"io"
	"net/http"
)

func main() {
	payload := []byte(\`{"source":"indonesia-bmkg","includeCalculatedReference":true,"records":[{"id":"INV-1","gregorianDate":"2026-11-12"}]}\`)
	req, _ := http.NewRequest("POST", "${url}", bytes.NewBuffer(payload))
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("X-API-Key", "hl_demo_buildgood_2026")

	resp, err := http.DefaultClient.Do(req)
	if err != nil {
		panic(err)
	}
	defer resp.Body.Close()

	body, _ := io.ReadAll(resp.Body)
	fmt.Println(string(body))
}`,
      };
    case "csharp":
      return {
        title,
        subtitle,
        code: `// Paid Cloud API — Batch POST in C# (.NET 8)
using System.Net.Http;
using System.Text;

using var client = new HttpClient();
client.DefaultRequestHeaders.Add("X-API-Key", "hl_demo_buildgood_2026");

var payload = """
{
  "source": "chicago-hilal",
  "includeCalculatedReference": true,
  "records": [
    { "id": "INV-2026-1111", "gregorianDate": "2026-11-11" }
  ]
}
""";

var res = await client.PostAsync(
    "${url}",
    new StringContent(payload, Encoding.UTF8, "application/json")
);
Console.WriteLine(await res.Content.ReadAsStringAsync());`,
      };
    case "curl":
      return {
        title,
        subtitle,
        code: `# Paid Cloud API — Batch Historical Conversion
curl -s -X POST "${url}" \\
  -H "Content-Type: application/json" \\
  -H "X-API-Key: hl_demo_buildgood_2026" \\
  -d '{
    "source": "chicago-hilal",
    "includeCalculatedReference": true,
    "records": [
      { "id": "INV-2026-1111", "gregorianDate": "2026-11-11" },
      { "id": "EID-2025-0331", "gregorianDate": "2025-03-31" }
    ]
  }' | jq .`,
      };
  }
}

export function ApiCodeExamples() {
  const [tier, setTier] = useState<TierMode>("free");
  const [paidUseCase, setPaidUseCase] = useState<PaidUseCase>("compare");
  const [lang, setLang] = useState<LangKey>("typescript");
  const [copied, setCopied] = useState(false);

  const baseUrl =
    typeof window !== "undefined" ? window.location.origin : "https://api.truehijri.dev";
  const snippet = getSnippet(baseUrl, tier, paidUseCase, lang);

  const handleCopy = () => {
    navigator.clipboard?.writeText(snippet.code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Terminal className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            Quickstart &amp; Multi-Language SDK Examples
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Drop-in TrueHijri client examples for both the Free Open-Source Core and Paid Cloud API across major backend languages.
          </p>
        </div>

        {/* Tier Toggle */}
        <div className="inline-flex rounded-lg p-1 bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 self-start">
          <button
            onClick={() => setTier("free")}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold transition cursor-pointer ${
              tier === "free"
                ? "bg-emerald-600 text-white shadow-xs"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            Free OSS Core
          </button>
          <button
            onClick={() => setTier("paid")}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold transition cursor-pointer ${
              tier === "paid"
                ? "bg-amber-500 text-slate-950 shadow-xs"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            Paid Cloud API
          </button>
        </div>
      </div>

      {/* Paid Use-Case Selector */}
      {tier === "paid" && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Example:
          </span>
          <button
            onClick={() => setPaidUseCase("compare")}
            className={`text-xs px-3 py-1.5 rounded-lg border font-medium cursor-pointer ${
              paidUseCase === "compare"
                ? "border-amber-500 bg-amber-50 dark:bg-amber-950/50 text-amber-900 dark:text-amber-300"
                : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800"
            }`}
          >
            Compare All 9 Committees (GET)
          </button>
          <button
            onClick={() => setPaidUseCase("batch")}
            className={`text-xs px-3 py-1.5 rounded-lg border font-medium cursor-pointer ${
              paidUseCase === "batch"
                ? "border-amber-500 bg-amber-50 dark:bg-amber-950/50 text-amber-900 dark:text-amber-300"
                : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800"
            }`}
          >
            Batch Business Backfill (POST)
          </button>
        </div>
      )}

      {/* Language Tabs (Google Developers SDK style) */}
      <div className="rounded-xl overflow-hidden border border-slate-800 bg-slate-950">
        <div className="flex items-center justify-between gap-2 px-3 pt-2 bg-slate-900/90 border-b border-slate-800 overflow-x-auto">
          <div className="flex items-center gap-1">
            {LANGUAGES.map((l) => (
              <button
                key={l.id}
                onClick={() => setLang(l.id)}
                className={`px-3 py-2 text-xs font-medium border-b-2 transition whitespace-nowrap cursor-pointer ${
                  lang === l.id
                    ? "border-emerald-400 text-emerald-300"
                    : "border-transparent text-slate-400 hover:text-slate-200"
                }`}
              >
                {l.label}
              </button>
            ))}
          </div>
          <button
            onClick={handleCopy}
            className="inline-flex items-center gap-1 text-xs font-medium text-slate-300 hover:text-white px-2.5 py-1 mb-1 rounded-md bg-slate-800 hover:bg-slate-700 cursor-pointer shrink-0"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? "Copied" : "Copy"}
          </button>
        </div>

        <div className="px-4 py-2.5 bg-slate-900/40 border-b border-slate-800/80">
          <div className="text-xs font-semibold text-slate-200">{snippet.title}</div>
          <div className="text-[11px] text-slate-400 mt-0.5">{snippet.subtitle}</div>
        </div>

        <pre className="p-4 text-xs font-mono text-emerald-200 overflow-x-auto leading-relaxed">
          {snippet.code}
        </pre>
      </div>
    </div>
  );
}
