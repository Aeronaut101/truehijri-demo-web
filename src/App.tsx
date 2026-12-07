import React, { useEffect, useState, useCallback } from "react";
import {
  Moon,
  RefreshCw,
  Code2,
  Building2,
  LayoutGrid,
  Compass,
  ExternalLink,
  Copy,
  Check,
  KeyRound,
  AlertTriangle,
  Sparkles,
  Clock,
  ShieldCheck,
  Play,
  Plus,
  Trash2,
} from "lucide-react";

interface HijriDate {
  year: number;
  month: number;
  monthName: string;
  day: number;
  formatted: string;
}

interface ComparisonItem {
  source: string;
  committeeName: string;
  methodology: string;
  timezone: string;
  region: string;
  tier: "oss" | "paid";
  monthsArchived: number;
  gregorianDate: string;
  afterMaghrib: boolean;
  hijriDate: HijriDate | null;
  fallbackUsed: boolean;
  monthStatus: {
    gregorianStart: string | null;
    previousMonthDays: number | null;
    currentMonthLength: number | null;
    sightingStatus: string;
    next29thEvening: string | null;
    announcementUrl: string | null;
    ingestedVia: string | null;
  };
  calculatedReference?: {
    source: string;
    formatted: string;
    dayDifference: number;
  };
  pollingWindow?: {
    windowState: string;
    recommendedPollIntervalMinutes: number;
    reason: string;
  };
}

interface HistoricalMonth {
  hijriYear: number;
  hijriMonth: number;
  monthName: string;
  gregorianStart: string;
  lengthDays: number | null;
  sightingStatus: string;
  sightingLocation: string | null;
  announcementUrl: string | null;
  ingestedVia: string;
}

interface UsageData {
  billingMode: string;
  apiKey: {
    organizationName: string;
    keyPrefix: string;
    tier: string;
    pricePer1kUsd: number;
    monthlyQuota: number;
  };
  summary: {
    totalRequests: number;
    totalBillableUnits: number;
    simulatedCostUsd: number;
    remainingQuota: number;
  };
  byEndpoint: Array<{
    endpoint: string;
    requests: number;
    units: number;
    simulatedCostUsd: number;
  }>;
}

interface BatchRow {
  id: string;
  label: string;
  gregorianDate: string;
}

interface BatchResultRow {
  id: string;
  label: string | null;
  gregorianDate: string;
  hijriDate: HijriDate | null;
  sightingStatus: string;
  fallbackUsed: boolean;
  announcementUrl: string | null;
  calculatedReference: {
    formatted: string;
    dayDifference: number;
  } | null;
}

type TabKey = "explorer" | "widget" | "business" | "docs";

const DEFAULT_BATCH_ROWS: BatchRow[] = [
  { id: "INV-2026-1111", label: "Q4 Zakat & Charity Distribution", gregorianDate: "2026-11-11" },
  { id: "PAY-2026-1012", label: "Monthly Payroll Close", gregorianDate: "2026-10-12" },
  { id: "EID-2025-0331", label: "Eid al-Fitr 1446 Holiday Ledger", gregorianDate: "2025-03-31" },
  { id: "RAM-2025-0301", label: "Ramadan 1446 Opening Entry", gregorianDate: "2025-03-01" },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<TabKey>("explorer");
  const [selectedDate, setSelectedDate] = useState("2026-12-07");
  const [afterMaghrib, setAfterMaghrib] = useState(false);
  const [apiKey, setApiKey] = useState("hl_demo_buildgood_2026");

  // Explorer state
  const [comparisons, setComparisons] = useState<ComparisonItem[]>([]);
  const [loadingCompare, setLoadingCompare] = useState(true);
  const [syncing, setSyncing] = useState(false);

  // Widget builder state
  const [widgetSource, setWidgetSource] = useState("chicago-hilal");
  const [widgetTheme, setWidgetTheme] = useState<"midnight" | "emerald" | "light">("midnight");
  const [widgetShowCalc, setWidgetShowCalc] = useState(true);
  const [copiedWidget, setCopiedWidget] = useState(false);

  // Business hub state
  const [bizSource, setBizSource] = useState("chicago-hilal");
  const [historyMonths, setHistoryMonths] = useState<HistoricalMonth[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [batchRows, setBatchRows] = useState<BatchRow[]>(DEFAULT_BATCH_ROWS);
  const [batchResults, setBatchResults] = useState<BatchResultRow[] | null>(null);
  const [batchMeta, setBatchMeta] = useState<{ units: number; costUsd: number } | null>(null);
  const [runningBatch, setRunningBatch] = useState(false);
  const [usage, setUsage] = useState<UsageData | null>(null);
  const [newOrgName, setNewOrgName] = useState("");
  const [mintedKey, setMintedKey] = useState<string | null>(null);

  // API Playground state
  const [playEndpoint, setPlayEndpoint] = useState<
    "oss-current" | "cloud-compare" | "cloud-history" | "cloud-convert"
  >("oss-current");
  const [playSource, setPlaySource] = useState("chicago-hilal");
  const [playOutput, setPlayOutput] = useState<string>("");
  const [playLoading, setPlayLoading] = useState(false);

  const apiHeaders = useCallback(
    () => ({
      "Content-Type": "application/json",
      "X-API-Key": apiKey,
    }),
    [apiKey],
  );

  const loadComparisons = useCallback(async () => {
    setLoadingCompare(true);
    try {
      const res = await fetch(
        `/api/v1/live/compare?date=${encodeURIComponent(selectedDate)}&afterMaghrib=${afterMaghrib}`,
        { headers: apiHeaders() },
      );
      if (res.ok) {
        const data = await res.json();
        setComparisons(data.comparisons || []);
      }
    } finally {
      setLoadingCompare(false);
    }
  }, [selectedDate, afterMaghrib, apiHeaders]);

  const loadUsage = useCallback(async () => {
    const res = await fetch("/api/v1/usage", { headers: apiHeaders() });
    if (res.ok) {
      setUsage(await res.json());
    }
  }, [apiHeaders]);

  const loadHistory = useCallback(async () => {
    setLoadingHistory(true);
    try {
      const res = await fetch(`/api/v1/history/months?source=${encodeURIComponent(bizSource)}`, {
        headers: apiHeaders(),
      });
      if (res.ok) {
        const data = await res.json();
        setHistoryMonths(data.months || []);
      }
    } finally {
      setLoadingHistory(false);
    }
  }, [bizSource, apiHeaders]);

  useEffect(() => {
    loadComparisons();
  }, [loadComparisons]);

  useEffect(() => {
    if (activeTab === "business") {
      loadHistory();
      loadUsage();
    }
  }, [activeTab, loadHistory, loadUsage]);

  const handleSyncAll = async () => {
    setSyncing(true);
    try {
      await fetch("/api/v1/scheduler/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      await loadComparisons();
    } finally {
      setSyncing(false);
    }
  };

  const handleBatchConvert = async () => {
    setRunningBatch(true);
    try {
      const res = await fetch("/api/v1/history/batch-convert", {
        method: "POST",
        headers: apiHeaders(),
        body: JSON.stringify({
          source: bizSource,
          afterMaghrib,
          includeCalculatedReference: true,
          records: batchRows.filter((r) => r.id && r.gregorianDate),
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setBatchResults(data.results || []);
        setBatchMeta({ units: data.billableUnits, costUsd: data.estimatedCostUsd });
        loadUsage();
      }
    } finally {
      setRunningBatch(false);
    }
  };

  const handleMintKey = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newOrgName.trim()) return;
    const res = await fetch("/api/v1/keys", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ organizationName: newOrgName.trim() }),
    });
    if (res.ok) {
      const data = await res.json();
      setMintedKey(data.apiKey);
      setApiKey(data.apiKey);
      setNewOrgName("");
      setTimeout(() => loadUsage(), 200);
    }
  };

  const runPlayground = async () => {
    setPlayLoading(true);
    try {
      let url = "";
      if (playEndpoint === "oss-current") {
        const src = playSource === "umm-al-qura" ? "umm-al-qura" : "chicago-hilal";
        url = `/api/oss/v1/current?source=${src}&date=${selectedDate}&afterMaghrib=${afterMaghrib}&includeCalculatedReference=true`;
      } else if (playEndpoint === "cloud-compare") {
        url = `/api/v1/live/compare?date=${selectedDate}&afterMaghrib=${afterMaghrib}`;
      } else if (playEndpoint === "cloud-history") {
        url = `/api/v1/history/months?source=${playSource}`;
      } else {
        url = `/api/v1/history/convert?source=${playSource}&date=${selectedDate}&includeCalculatedReference=true`;
      }
      const res = await fetch(url, { headers: apiHeaders() });
      const json = await res.json();
      setPlayOutput(JSON.stringify(json, null, 2));
      loadUsage();
    } finally {
      setPlayLoading(false);
    }
  };

  const widgetData = comparisons.find((c) => c.source === widgetSource) ?? comparisons[0];
  const widgetSnippet = `<div id="hilal-widget" data-source="${widgetSource}" data-theme="${widgetTheme}"></div>
<script>
  fetch("${window.location.origin}/api/${widgetSource === "chicago-hilal" || widgetSource === "umm-al-qura" ? "oss/v1/current" : "v1/history/convert"}?source=${widgetSource}&includeCalculatedReference=${widgetShowCalc}")
    .then(r => r.json())
    .then(d => {
      document.getElementById("hilal-widget").innerText =
        d.hijriDate ? d.hijriDate.formatted + " (" + d.committeeName + ")" : "Pending 29th-night sighting";
    });
</script>`;

  const copyWidgetCode = () => {
    navigator.clipboard?.writeText(widgetSnippet);
    setCopiedWidget(true);
    setTimeout(() => setCopiedWidget(false), 1800);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Hero Header */}
      <header className="bg-slate-950 text-white border-b border-emerald-900/40">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-11 h-11 rounded-xl bg-emerald-500/15 border border-emerald-400/30 flex items-center justify-center shrink-0">
                <Moon className="w-6 h-6 text-emerald-300" />
              </div>
              <div>
                <div className="flex items-center gap-2.5 flex-wrap">
                  <h1 className="text-xl sm:text-2xl font-bold tracking-tight">
                    Hilal Sighting API
                  </h1>
                  <span className="text-xs font-medium px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                    BuildGood Hackathon MVP
                  </span>
                </div>
                <p className="text-sm text-slate-300 mt-1 max-w-2xl">
                  Automatic sunnah moon-sighting Hijri dates directly from regional committees — zero manual day offsets, zero silent fallbacks.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-800 text-slate-300">
                OSS Core: <strong className="text-emerald-300">2 sources (MIT)</strong>
              </span>
              <span className="text-xs px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-800 text-slate-300">
                Cloud Tier: <strong className="text-amber-300">7 sources + History</strong>
              </span>
            </div>
          </div>

          {/* Navigation Tabs */}
          <nav className="flex gap-2 mt-6 overflow-x-auto pb-1">
            {[
              { id: "explorer", label: "Committee Explorer", icon: Compass },
              { id: "widget", label: "Embeddable Widget", icon: LayoutGrid },
              { id: "business", label: "Business Converter & Metering", icon: Building2 },
              { id: "docs", label: "API Docs & Playground", icon: Code2 },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as TabKey)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition whitespace-nowrap cursor-pointer ${
                    active
                      ? "bg-emerald-500 text-slate-950 shadow-sm"
                      : "bg-slate-900/70 text-slate-300 hover:bg-slate-800 hover:text-white"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {tab.label}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
        {/* TAB 1: COMMITTEE EXPLORER */}
        {activeTab === "explorer" && (
          <div className="space-y-6">
            {/* Control Bar */}
            <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
              <div className="flex flex-wrap items-center gap-3">
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Gregorian Date
                </label>
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 text-sm font-medium bg-white"
                />
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => setSelectedDate("2026-12-07")}
                    className="text-xs px-2.5 py-1 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                  >
                    Today (Dec 7, 2026)
                  </button>
                  <button
                    onClick={() => setSelectedDate("2025-03-31")}
                    className="text-xs px-2.5 py-1 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                  >
                    Eid al-Fitr 1446
                  </button>
                </div>
                <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer ml-1">
                  <input
                    type="checkbox"
                    checked={afterMaghrib}
                    onChange={(e) => setAfterMaghrib(e.target.checked)}
                    className="rounded border-slate-300 accent-emerald-600"
                  />
                  After Maghrib (+1 day)
                </label>
              </div>

              <button
                onClick={handleSyncAll}
                disabled={syncing}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-slate-900 text-white text-sm font-medium hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
              >
                <RefreshCw className={`w-4 h-4 ${syncing ? "animate-spin" : ""}`} />
                {syncing ? "Syncing Live Adapters..." : "Sync Live Adapters"}
              </button>
            </div>

            {/* Committee Cards Grid */}
            {loadingCompare ? (
              <div className="text-center py-16 text-slate-500">
                Loading verified committee sighting data...
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {comparisons.map((item) => {
                  const isPending = !item.hijriDate;
                  const diff = item.calculatedReference?.dayDifference ?? 0;
                  return (
                    <div
                      key={item.source}
                      className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs flex flex-col justify-between gap-4 hover:border-emerald-300 transition"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span
                                className={`text-[11px] font-semibold uppercase px-2 py-0.5 rounded-full ${
                                  item.tier === "oss"
                                    ? "bg-emerald-100 text-emerald-800"
                                    : "bg-amber-100 text-amber-800"
                                }`}
                              >
                                {item.tier === "oss" ? "OSS Core + Paid" : "Paid Cloud"}
                              </span>
                              <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                                {item.methodology === "calculated"
                                  ? "Calculated Baseline"
                                  : "Physical Sighting"}
                              </span>
                            </div>
                            <h3 className="font-semibold text-slate-900 mt-2 leading-snug">
                              {item.committeeName}
                            </h3>
                            <p className="text-xs text-slate-500 mt-0.5">
                              {item.timezone} · {item.monthsArchived} verified months archived
                            </p>
                          </div>
                        </div>

                        {/* Date Display */}
                        <div
                          className={`mt-4 p-3.5 rounded-lg border ${
                            isPending
                              ? "bg-amber-50/70 border-amber-200"
                              : "bg-slate-950 text-white border-slate-800"
                          }`}
                        >
                          {isPending ? (
                            <div className="flex items-start gap-2 text-amber-900">
                              <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0 text-amber-600" />
                              <div>
                                <div className="text-sm font-semibold">
                                  Pending Committee Announcement
                                </div>
                                <div className="text-xs text-amber-800 mt-0.5">
                                  <code>fallbackUsed: false</code> — never silently substitutes Saudi calculated dates.
                                </div>
                              </div>
                            </div>
                          ) : (
                            <>
                              <div className="text-xs text-emerald-300 font-medium uppercase tracking-wider">
                                Verified Hijri Date
                              </div>
                              <div className="text-lg font-bold mt-0.5">
                                {item.hijriDate!.formatted}
                              </div>
                              <div className="flex items-center justify-between text-xs text-slate-300 mt-2 pt-2 border-t border-slate-800">
                                <span>
                                  1st of month: {item.monthStatus.gregorianStart}
                                </span>
                                {item.source !== "umm-al-qura" && (
                                  <span
                                    className={`font-semibold ${
                                      diff !== 0 ? "text-amber-300" : "text-emerald-300"
                                    }`}
                                  >
                                    {diff === 0
                                      ? "Matches Umm al-Qura"
                                      : `${diff > 0 ? "+" : ""}${diff}d vs Umm al-Qura`}
                                  </span>
                                )}
                              </div>
                            </>
                          )}
                        </div>
                      </div>

                      {/* Footer Metadata & Polling State */}
                      <div className="space-y-2 text-xs text-slate-600 border-t border-slate-100 pt-3">
                        <div className="flex items-center justify-between">
                          <span className="flex items-center gap-1.5">
                            <Clock className="w-3.5 h-3.5 text-slate-400" />
                            Next 29th night:
                          </span>
                          <span className="font-medium text-slate-900">
                            {item.monthStatus.next29thEvening ?? "Awaiting sync"}
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span>29th-Night Scheduler:</span>
                          <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                            {item.pollingWindow?.windowState ?? "dormant"}
                          </span>
                        </div>
                        {item.monthStatus.announcementUrl && (
                          <a
                            href={item.monthStatus.announcementUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-emerald-700 hover:text-emerald-800 font-medium pt-1"
                          >
                            View official source
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: EMBEDDABLE WIDGET */}
        {activeTab === "widget" && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-5 shadow-xs">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Embeddable Hijri Date Widget
                </h2>
                <p className="text-sm text-slate-600 mt-1">
                  Drop an automatically updating, committee-verified Hijri date card onto any mosque website, Islamic school portal, or business app.
                </p>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                    Moon Sighting Source
                  </label>
                  <select
                    value={widgetSource}
                    onChange={(e) => setWidgetSource(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                  >
                    {comparisons.map((c) => (
                      <option key={c.source} value={c.source}>
                        {c.committeeName} ({c.tier === "oss" ? "OSS Free" : "Paid Cloud"})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                    Widget Theme
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {(["midnight", "emerald", "light"] as const).map((t) => (
                      <button
                        key={t}
                        onClick={() => setWidgetTheme(t)}
                        className={`px-3 py-2 rounded-lg text-sm font-medium capitalize border cursor-pointer ${
                          widgetTheme === t
                            ? "border-emerald-600 bg-emerald-50 text-emerald-900"
                            : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                        }`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>

                <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={widgetShowCalc}
                    onChange={(e) => setWidgetShowCalc(e.target.checked)}
                    className="rounded border-slate-300 accent-emerald-600"
                  />
                  Show calculated (Umm al-Qura) comparison badge
                </label>
              </div>

              {/* Copyable Snippet */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Embed Snippet
                  </span>
                  <button
                    onClick={copyWidgetCode}
                    className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 hover:text-emerald-800 cursor-pointer"
                  >
                    {copiedWidget ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedWidget ? "Copied!" : "Copy HTML"}
                  </button>
                </div>
                <pre className="p-3.5 rounded-lg bg-slate-950 text-emerald-200 text-xs overflow-x-auto leading-relaxed">
                  {widgetSnippet}
                </pre>
              </div>
            </div>

            {/* Live Widget Preview */}
            <div className="bg-slate-200/70 rounded-xl border border-slate-300 p-8 flex flex-col items-center justify-center">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-4">
                Live Widget Preview
              </span>
              <div
                className={`w-full max-w-sm rounded-2xl p-6 shadow-xl border transition ${
                  widgetTheme === "midnight"
                    ? "bg-slate-950 text-white border-slate-800"
                    : widgetTheme === "emerald"
                      ? "bg-emerald-950 text-white border-emerald-800"
                      : "bg-white text-slate-900 border-slate-200"
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Moon
                      className={`w-5 h-5 ${
                        widgetTheme === "light" ? "text-emerald-700" : "text-emerald-400"
                      }`}
                    />
                    <span className="text-xs font-semibold uppercase tracking-wider opacity-75">
                      {widgetData?.committeeName ?? "Chicago Hilal Committee"}
                    </span>
                  </div>
                  <ShieldCheck
                    className={`w-4 h-4 ${
                      widgetTheme === "light" ? "text-emerald-600" : "text-emerald-400"
                    }`}
                  />
                </div>

                <div className="mt-4">
                  <div className="text-2xl font-bold tracking-tight">
                    {widgetData?.hijriDate?.formatted ?? "Pending Sighting"}
                  </div>
                  <div className="text-sm opacity-75 mt-1">
                    Gregorian: {selectedDate}
                  </div>
                </div>

                <div className="mt-5 pt-4 border-t border-current/15 flex items-center justify-between text-xs opacity-80">
                  <span>Next 29th Night: {widgetData?.monthStatus.next29thEvening ?? "TBD"}</span>
                  {widgetShowCalc && widgetData?.calculatedReference && (
                    <span>
                      vs. UQ:{" "}
                      {widgetData.calculatedReference.dayDifference === 0
                        ? "0d"
                        : `${widgetData.calculatedReference.dayDifference > 0 ? "+" : ""}${widgetData.calculatedReference.dayDifference}d`}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: BUSINESS CONVERTER & METERING HUB */}
        {activeTab === "business" && (
          <div className="space-y-6">
            {/* Metering Summary Banner */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Active API Key
                </div>
                <div className="font-mono text-sm font-bold text-slate-900 mt-1 truncate">
                  {usage?.apiKey.keyPrefix ?? "hl_demo_buil"}...
                </div>
                <div className="text-xs text-slate-500 mt-0.5">
                  {usage?.apiKey.organizationName ?? "BuildGood Hackathon Demo"}
                </div>
              </div>
              <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Metered Requests
                </div>
                <div className="text-2xl font-bold text-slate-900 mt-1">
                  {usage?.summary.totalRequests ?? 0}
                </div>
                <div className="text-xs text-slate-500 mt-0.5">
                  {usage?.summary.totalBillableUnits ?? 0} billable units
                </div>
              </div>
              <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Simulated Cost ($0.50/1k)
                </div>
                <div className="text-2xl font-bold text-emerald-700 mt-1">
                  ${(usage?.summary.simulatedCostUsd ?? 0).toFixed(4)}
                </div>
                <div className="text-xs text-slate-500 mt-0.5">
                  Simulated billing (no real charges)
                </div>
              </div>
              <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Mint Paid API Key
                </div>
                <form onSubmit={handleMintKey} className="mt-1.5 flex gap-1.5">
                  <input
                    type="text"
                    value={newOrgName}
                    onChange={(e) => setNewOrgName(e.target.value)}
                    placeholder="Business name..."
                    className="w-full px-2.5 py-1 rounded-md border border-slate-300 text-xs"
                  />
                  <button
                    type="submit"
                    className="px-2.5 py-1 rounded-md bg-emerald-600 text-white text-xs font-medium hover:bg-emerald-700 cursor-pointer shrink-0"
                  >
                    <KeyRound className="w-3.5 h-3.5" />
                  </button>
                </form>
                {mintedKey && (
                  <div className="text-[11px] font-mono text-emerald-700 mt-1 truncate">
                    Active: {mintedKey}
                  </div>
                )}
              </div>
            </div>

            {/* Batch Business Date Backfill */}
            <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    Business Historical Date Backfill (Batch API)
                  </h2>
                  <p className="text-sm text-slate-600">
                    Retroactively convert past invoices, payroll, or zakat records using 2–3 years of verified committee sightings.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={bizSource}
                    onChange={(e) => setBizSource(e.target.value)}
                    className="px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                  >
                    {comparisons.map((c) => (
                      <option key={c.source} value={c.source}>
                        {c.committeeName} ({c.monthsArchived} mo)
                      </option>
                    ))}
                  </select>
                  <button
                    onClick={handleBatchConvert}
                    disabled={runningBatch}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4" />
                    {runningBatch ? "Converting..." : "Convert Batch"}
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                {batchRows.map((row, idx) => (
                  <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                    <input
                      value={row.id}
                      onChange={(e) => {
                        const next = [...batchRows];
                        next[idx] = { ...next[idx], id: e.target.value };
                        setBatchRows(next);
                      }}
                      placeholder="Record ID"
                      className="col-span-3 px-2.5 py-1.5 rounded-lg border border-slate-300 text-sm font-mono"
                    />
                    <input
                      value={row.label}
                      onChange={(e) => {
                        const next = [...batchRows];
                        next[idx] = { ...next[idx], label: e.target.value };
                        setBatchRows(next);
                      }}
                      placeholder="Description"
                      className="col-span-5 px-2.5 py-1.5 rounded-lg border border-slate-300 text-sm"
                    />
                    <input
                      type="date"
                      value={row.gregorianDate}
                      onChange={(e) => {
                        const next = [...batchRows];
                        next[idx] = { ...next[idx], gregorianDate: e.target.value };
                        setBatchRows(next);
                      }}
                      className="col-span-3 px-2.5 py-1.5 rounded-lg border border-slate-300 text-sm"
                    />
                    <button
                      onClick={() => setBatchRows(batchRows.filter((_, i) => i !== idx))}
                      className="col-span-1 p-1.5 text-slate-400 hover:text-rose-600 cursor-pointer"
                      title="Remove row"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
                <button
                  onClick={() =>
                    setBatchRows([
                      ...batchRows,
                      { id: `REC-${batchRows.length + 1}`, label: "New Record", gregorianDate: "2026-09-12" },
                    ])
                  }
                  className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 hover:text-emerald-800 pt-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Business Record
                </button>
              </div>

              {batchResults && (
                <div className="mt-4 border-t border-slate-200 pt-4">
                  <div className="flex items-center justify-between mb-2 text-xs text-slate-600">
                    <span className="font-semibold text-slate-900">
                      Conversion Results ({batchResults.length} records)
                    </span>
                    {batchMeta && (
                      <span>
                        Metered: <strong>{batchMeta.units} units</strong> · Est. cost:{" "}
                        <strong>${batchMeta.costUsd.toFixed(5)}</strong>
                      </span>
                    )}
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left border-collapse">
                      <thead>
                        <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                          <th className="py-2 pr-3">ID</th>
                          <th className="py-2 pr-3">Gregorian</th>
                          <th className="py-2 pr-3">Committee Hijri Date</th>
                          <th className="py-2 pr-3">Umm al-Qura Ref</th>
                          <th className="py-2">Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {batchResults.map((r) => (
                          <tr key={r.id} className="border-b border-slate-100">
                            <td className="py-2 pr-3 font-mono text-xs">{r.id}</td>
                            <td className="py-2 pr-3">{r.gregorianDate}</td>
                            <td className="py-2 pr-3 font-semibold text-slate-900">
                              {r.hijriDate?.formatted ?? "Outside verified archive"}
                            </td>
                            <td className="py-2 pr-3 text-slate-600">
                              {r.calculatedReference?.formatted ?? "—"}
                            </td>
                            <td className="py-2">
                              <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800">
                                {r.sightingStatus}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>

            {/* Verified Multi-Year Archive Browser */}
            <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs">
              <h3 className="text-base font-bold text-slate-900 mb-1">
                Verified Public Sighting Archive ({bizSource})
              </h3>
              <p className="text-xs text-slate-500 mb-4">
                Stored in PostgreSQL with full source URLs and 29 vs. 30-day cycle lengths.
              </p>
              {loadingHistory ? (
                <div className="text-sm text-slate-500 py-6">Loading archived months...</div>
              ) : historyMonths.length === 0 ? (
                <div className="text-sm text-slate-500 py-6">
                  No automated archive rows stored yet for this committee — use verified admin override or sync adapters.
                </div>
              ) : (
                <div className="overflow-x-auto max-h-80 overflow-y-auto">
                  <table className="w-full text-sm text-left border-collapse">
                    <thead className="sticky top-0 bg-white">
                      <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                        <th className="py-2 pr-3">Hijri Month</th>
                        <th className="py-2 pr-3">1st Day (Gregorian)</th>
                        <th className="py-2 pr-3">Length</th>
                        <th className="py-2 pr-3">Sighting Outcome</th>
                        <th className="py-2">Source</th>
                      </tr>
                    </thead>
                    <tbody>
                      {historyMonths.slice(0, 36).map((m) => (
                        <tr
                          key={`${m.hijriYear}-${m.hijriMonth}`}
                          className="border-b border-slate-100"
                        >
                          <td className="py-2 pr-3 font-medium">
                            {m.monthName} {m.hijriYear} AH
                          </td>
                          <td className="py-2 pr-3 font-mono text-xs">{m.gregorianStart}</td>
                          <td className="py-2 pr-3">
                            {m.lengthDays ? (
                              <span className="text-xs font-semibold px-2 py-0.5 rounded bg-slate-100">
                                {m.lengthDays} days
                              </span>
                            ) : (
                              <span className="text-xs text-slate-400">Current</span>
                            )}
                          </td>
                          <td className="py-2 pr-3 text-xs text-slate-600">
                            {m.sightingStatus}
                            {m.sightingLocation ? ` (${m.sightingLocation})` : ""}
                          </td>
                          <td className="py-2">
                            {m.announcementUrl && (
                              <a
                                href={m.announcementUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="text-xs text-emerald-700 hover:underline inline-flex items-center gap-1"
                              >
                                Proof <ExternalLink className="w-3 h-3" />
                              </a>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 4: INTERACTIVE API DOCS & PLAYGROUND */}
        {activeTab === "docs" && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-white rounded-xl border border-emerald-200 p-5 shadow-xs">
                <span className="text-xs font-semibold uppercase px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                  Open-Source Core (MIT)
                </span>
                <h3 className="text-base font-bold mt-2">/api/oss/v1/*</h3>
                <p className="text-sm text-slate-600 mt-1">
                  Self-hostable, zero-database live engine supporting 2 flagship sources (<code>chicago-hilal</code> & <code>umm-al-qura</code>).
                </p>
                <ul className="text-xs font-mono text-slate-700 mt-3 space-y-1.5">
                  <li>GET /api/oss/v1/health</li>
                  <li>GET /api/oss/v1/sources</li>
                  <li>GET /api/oss/v1/current?source=chicago-hilal</li>
                </ul>
              </div>
              <div className="bg-white rounded-xl border border-amber-200 p-5 shadow-xs">
                <span className="text-xs font-semibold uppercase px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                  Closed-Source Cloud API (Metered)
                </span>
                <h3 className="text-base font-bold mt-2">/api/v1/*</h3>
                <p className="text-sm text-slate-600 mt-1">
                  PostgreSQL-backed tier with 7 regional committees, 2–3 years of archived history, batch business conversion, API keys, and audit-logged overrides.
                </p>
                <ul className="text-xs font-mono text-slate-700 mt-3 space-y-1.5">
                  <li>GET /api/v1/live/compare?date=2026-12-07</li>
                  <li>GET /api/v1/history/months?source=chicago-hilal</li>
                  <li>POST /api/v1/history/batch-convert</li>
                  <li>POST /api/v1/admin/override (Bearer token)</li>
                </ul>
              </div>
            </div>

            {/* Interactive Runner */}
            <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-4">
              <h3 className="text-base font-bold text-slate-900">Live API Playground</h3>
              <div className="flex flex-wrap items-center gap-3">
                <select
                  value={playEndpoint}
                  onChange={(e) => setPlayEndpoint(e.target.value as typeof playEndpoint)}
                  className="px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                >
                  <option value="oss-current">OSS: GET /api/oss/v1/current</option>
                  <option value="cloud-compare">Paid: GET /api/v1/live/compare</option>
                  <option value="cloud-history">Paid: GET /api/v1/history/months</option>
                  <option value="cloud-convert">Paid: GET /api/v1/history/convert</option>
                </select>

                {playEndpoint !== "cloud-compare" && (
                  <select
                    value={playSource}
                    onChange={(e) => setPlaySource(e.target.value)}
                    className="px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                  >
                    {(playEndpoint === "oss-current"
                      ? comparisons.filter((c) => c.tier === "oss")
                      : comparisons
                    ).map((c) => (
                      <option key={c.source} value={c.source}>
                        {c.source}
                      </option>
                    ))}
                  </select>
                )}

                <button
                  onClick={runPlayground}
                  disabled={playLoading}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 text-white text-sm font-medium hover:bg-slate-800 cursor-pointer"
                >
                  <Play className="w-4 h-4" />
                  {playLoading ? "Running..." : "Send Live Request"}
                </button>
              </div>

              <pre className="p-4 rounded-xl bg-slate-950 text-emerald-200 text-xs overflow-x-auto max-h-96 leading-relaxed">
                {playOutput || '// Click "Send Live Request" to inspect the real JSON payload from the server.'}
              </pre>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
