import React, { useEffect, useState, useCallback, useMemo } from "react";
import {
  Moon,
  Sun,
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
  ShieldAlert,
  Play,
  Plus,
  Trash2,
  Search,
  MapPin,
  X,
} from "lucide-react";
import { ApiCodeExamples } from "./components/ApiCodeExamples";
import { StoryPage } from "./components/StoryPage";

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
  methodology: "physical_sighting" | "rukyat_criteria" | "calculated" | string;
  sightingScope?: string;
  opticalAidPolicy?: string;
  criteriaSummary?: string;
  timezone: string;
  region: string;
  tier: "oss" | "paid";
  monthsArchived: number;
  gregorianDate: string;
  committeeLocalDate?: string;
  committeeLocalTime?: string;
  afterMaghrib: boolean;
  hijriDate: HijriDate | null;
  fallbackUsed: boolean;
  provisional?: boolean;
  provisionalReason?: string | null;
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

interface WebhookSub {
  id: number;
  url: string;
  committeeSlugs: string[];
  events: string[];
  signingSecretMasked: string;
  active: boolean;
  createdAt: string;
}

interface WebhookDelivery {
  id: number;
  subscriptionId: number;
  eventType: string;
  committeeSlug: string | null;
  statusCode: number | null;
  success: boolean;
  errorMessage: string | null;
  deliveredAt: string;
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

interface AuditEntry {
  id: number;
  lunarMonthId: number;
  actor: string;
  reason: string;
  evidenceUrl: string | null;
  createdAt: string;
  newState?: {
    monthName?: string;
    hijriYear?: number;
    gregorianStart?: string;
    sightingStatus?: string;
  };
}

type TabKey = "explorer" | "widget" | "business" | "docs" | "admin";

const HIJRI_MONTHS = [
  "Muharram",
  "Safar",
  "Rabi al-Awwal",
  "Rabi al-Thani",
  "Jumada al-Awwal",
  "Jumada al-Thani",
  "Rajab",
  "Sha'ban",
  "Ramadan",
  "Shawwal",
  "Dhul Qi'dah",
  "Dhul Hijjah",
];

const DEFAULT_BATCH_ROWS: BatchRow[] = [
  { id: "INV-2026-1111", label: "Q4 Zakat & Charity Distribution", gregorianDate: "2026-11-11" },
  { id: "PAY-2026-1012", label: "Monthly Payroll Close", gregorianDate: "2026-10-12" },
  { id: "EID-2025-0331", label: "Eid al-Fitr 1446 Holiday Ledger", gregorianDate: "2025-03-31" },
  { id: "RAM-2025-0301", label: "Ramadan 1446 Opening Entry", gregorianDate: "2025-03-01" },
];

const SCOPE_LABELS: Record<string, string> = {
  local: "Local Horizon",
  national: "National Sighting",
  continental: "Continental Matla",
  regional_mou: "Local + Morocco MOU",
  regional_shared: "Regional Shared",
  regional_criteria: "MABIMS Regional",
  global: "Global Sighting",
  calculated_local: "Makkah Calculation",
  calculated_global: "KRM / ECFR Calc",
};

const OPTICAL_LABELS: Record<string, string> = {
  naked_eye_only: "Naked Eye",
  optical_aid_allowed: "Optical Aid OK",
  astronomical_threshold: "≥3° Alt · ≥6.4° Elong",
  calculated: "Astronomical Calc",
};

const METHODOLOGY_META: Record<string, { label: string; cls: string }> = {
  physical_sighting: {
    label: "Physical Sighting",
    cls: "bg-emerald-50 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/70",
  },
  rukyat_criteria: {
    label: "Rukyat + MABIMS",
    cls: "bg-sky-50 dark:bg-sky-950/70 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800/70",
  },
  calculated: {
    label: "Calculated",
    cls: "bg-amber-50 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800/70",
  },
};

const LOCATION_KEYWORDS: Record<string, string> = {
  "chicago-hilal": "chicago illinois usa united states north america america canada mexico caribbean trinidad chile americas",
  "chc-usa": "usa united states new york houston dallas detroit los angeles california texas chicago north america america",
  "toronto-hilal": "toronto ontario canada montreal vancouver ottawa north america america",
  "new-crescent-uk": "uk united kingdom britain england scotland wales london birmingham manchester leeds europe",
  "wifaqul-ulama-uk": "uk united kingdom britain england london birmingham bradford leicester europe morocco",
  "germany-zmd": "germany deutschland berlin munich frankfurt cologne hamburg central europe europe eu",
  "morocco-habous": "morocco maroc rabat casablanca marrakesh fez tangier north africa africa maghreb",
  "egypt-darifta": "egypt misr cairo alexandria giza north africa africa middle east mena",
  "south-africa-wifaq": "south africa johannesburg cape town durban pretoria southern africa africa",
  "palestine-darifta": "palestine jerusalem al-quds hebron ramallah gaza levant middle east",
  "jordan-aliftaa": "jordan amman zarqa irbid levant middle east",
  "umm-al-qura": "saudi arabia makkah mecca madinah medina riyadh jeddah gulf middle east",
  "pakistan-ruet": "pakistan karachi lahore islamabad peshawar quetta south asia asia",
  "indonesia-bmkg": "indonesia jakarta surabaya bandung medan southeast asia se asia asia mabims",
  "malaysia-jakim": "malaysia kuala lumpur penang johor singapore brunei southeast asia se asia asia mabims",
  "moonsighting-australia": "australia sydney melbourne perth brisbane adelaide oceania asia pacific",
  "diyanet-turkey": "turkey turkiye istanbul ankara izmir europe balkans diyanet calculated",
  "isna-fcna": "usa united states canada north america isna fcna fiqh council new york chicago toronto calculated",
};

const COMMON_TIMEZONES = [
  "America/Los_Angeles",
  "America/Denver",
  "America/Chicago",
  "America/New_York",
  "America/Toronto",
  "Europe/London",
  "Europe/Berlin",
  "Africa/Casablanca",
  "Africa/Cairo",
  "Africa/Johannesburg",
  "Asia/Riyadh",
  "Asia/Karachi",
  "Asia/Jakarta",
  "Asia/Kuala_Lumpur",
  "Australia/Sydney",
  "UTC",
];

function getDetectedTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  } catch {
    return "UTC";
  }
}

function getTodayIsoInTimeZone(timeZone: string): string {
  try {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(new Date());
    const y = parts.find((p) => p.type === "year")?.value;
    const m = parts.find((p) => p.type === "month")?.value;
    const d = parts.find((p) => p.type === "day")?.value;
    if (y && m && d) return `${y}-${m}-${d}`;
  } catch {
    // fall through
  }
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

function formatNowInTimeZone(timeZone: string): string {
  try {
    return new Intl.DateTimeFormat("en-US", {
      timeZone,
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
      timeZoneName: "short",
    }).format(new Date());
  } catch {
    return new Date().toISOString();
  }
}

export default function App() {
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    const saved =
      window.localStorage.getItem("truehijri-theme") ??
      window.localStorage.getItem("hilal-theme");
    if (saved === "dark") return true;
    if (saved === "light") return false;
    return window.matchMedia?.("(prefers-color-scheme: dark)").matches ?? false;
  });

  useEffect(() => {
    document.documentElement.classList.toggle("dark", darkMode);
    window.localStorage.setItem("truehijri-theme", darkMode ? "dark" : "light");
  }, [darkMode]);

  const [showStory, setShowStory] = useState<boolean>(() => {
    if (typeof window === "undefined") return true;
    const params = new URLSearchParams(window.location.search);
    const path = window.location.pathname;
    const host = window.location.hostname;
    if (
      params.has("tab") ||
      path.startsWith("/app") ||
      path.startsWith("/docs") ||
      host.startsWith("developers.") ||
      host.startsWith("docs.")
    ) {
      return false;
    }
    return true;
  });

  const [activeTab, setActiveTab] = useState<TabKey>(() => {
    if (typeof window === "undefined") return "explorer";
    const params = new URLSearchParams(window.location.search);
    const t = params.get("tab") as TabKey | null;
    if (t && ["explorer", "widget", "business", "docs", "admin"].includes(t)) return t;
    if (
      window.location.pathname.startsWith("/docs") ||
      window.location.hostname.startsWith("developers.") ||
      window.location.hostname.startsWith("docs.")
    ) {
      return "docs";
    }
    return "explorer";
  });
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);
  const detectedTimeZone = useMemo(() => getDetectedTimeZone(), []);
  const [userTimeZone, setUserTimeZone] = useState<string>(() => getDetectedTimeZone());
  const [dateMode, setDateMode] = useState<"live_regional" | "fixed_date">("live_regional");
  const [selectedDate, setSelectedDate] = useState(() => getTodayIsoInTimeZone(getDetectedTimeZone()));
  const [afterMaghrib, setAfterMaghrib] = useState(false);
  const [apiKey, setApiKey] = useState("hl_demo_buildgood_2026");

  // Explorer state
  const [comparisons, setComparisons] = useState<ComparisonItem[]>([]);
  const [loadingCompare, setLoadingCompare] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [locationQuery, setLocationQuery] = useState("");
  const [regionFilter, setRegionFilter] = useState("all");
  const [methodFilter, setMethodFilter] = useState("all");
  const [scopeFilter, setScopeFilter] = useState("all");

  const filteredComparisons = useMemo(() => {
    const q = locationQuery.trim().toLowerCase();
    return comparisons.filter((item) => {
      if (regionFilter !== "all") {
        if (regionFilter === "asia_pacific_all") {
          if (item.region !== "south_southeast_asia" && item.region !== "asia_pacific") {
            return false;
          }
        } else if (item.region !== regionFilter) {
          return false;
        }
      }
      if (methodFilter !== "all" && item.methodology !== methodFilter) {
        return false;
      }
      if (scopeFilter !== "all") {
        if (scopeFilter === "regional") {
          if (
            item.sightingScope !== "regional_mou" &&
            item.sightingScope !== "regional_shared" &&
            item.sightingScope !== "regional_criteria"
          ) {
            return false;
          }
        } else if (item.sightingScope !== scopeFilter) {
          return false;
        }
      }
      if (q) {
        const haystack = [
          item.source,
          item.committeeName,
          item.timezone,
          item.region,
          item.criteriaSummary ?? "",
          LOCATION_KEYWORDS[item.source] ?? "",
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [comparisons, locationQuery, regionFilter, methodFilter, scopeFilter]);

  const hasActiveFilters =
    locationQuery.trim().length > 0 ||
    regionFilter !== "all" ||
    methodFilter !== "all" ||
    scopeFilter !== "all";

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

  // Webhook subscriptions state
  const [webhooks, setWebhooks] = useState<WebhookSub[]>([]);
  const [webhookDeliveries, setWebhookDeliveries] = useState<WebhookDelivery[]>([]);
  const [whUrl, setWhUrl] = useState("");
  const [whCommittee, setWhCommittee] = useState("all");
  const [whCreatedSecret, setWhCreatedSecret] = useState<string | null>(null);
  const [whFeedback, setWhFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [whBusy, setWhBusy] = useState(false);

  // API Playground state
  const [playEndpoint, setPlayEndpoint] = useState<
    "oss-current" | "cloud-compare" | "cloud-history" | "cloud-convert"
  >("oss-current");
  const [playSource, setPlaySource] = useState("chicago-hilal");
  const [playOutput, setPlayOutput] = useState<string>("");
  const [playLoading, setPlayLoading] = useState(false);

  // Admin Override state
  const [adminToken, setAdminToken] = useState("");
  const [ovSource, setOvSource] = useState("chicago-hilal");
  const [ovYear, setOvYear] = useState(1448);
  const [ovMonth, setOvMonth] = useState(6);
  const [ovGregorianStart, setOvGregorianStart] = useState("");
  const [ovStatus, setOvStatus] = useState<"sighted" | "not_sighted_30_days">("sighted");
  const [ovLocation, setOvLocation] = useState("");
  const [ovEvidenceUrl, setOvEvidenceUrl] = useState("");
  const [ovActor, setOvActor] = useState("");
  const [ovReason, setOvReason] = useState("");
  const [ovSubmitting, setOvSubmitting] = useState(false);
  const [ovFeedback, setOvFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [auditLogs, setAuditLogs] = useState<AuditEntry[]>([]);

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
      const qs =
        dateMode === "live_regional"
          ? `afterMaghrib=${afterMaghrib}`
          : `date=${encodeURIComponent(selectedDate)}&afterMaghrib=${afterMaghrib}`;
      const res = await fetch(`/api/v1/live/compare?${qs}`, {
        headers: apiHeaders(),
      });
      if (res.ok) {
        const data = await res.json();
        setComparisons(data.comparisons || []);
      }
    } finally {
      setLoadingCompare(false);
    }
  }, [dateMode, selectedDate, afterMaghrib, apiHeaders]);

  const loadUsage = useCallback(async () => {
    const res = await fetch("/api/v1/usage", { headers: apiHeaders() });
    if (res.ok) {
      setUsage(await res.json());
    }
  }, [apiHeaders]);

  const loadWebhooks = useCallback(async () => {
    const res = await fetch("/api/v1/webhooks", { headers: apiHeaders() });
    if (res.ok) {
      const data = await res.json();
      setWebhooks(data.webhooks || []);
      setWebhookDeliveries(data.recentDeliveries || []);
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

  const loadAuditLogs = useCallback(async () => {
    const res = await fetch("/api/v1/admin/overrides", { headers: apiHeaders() });
    if (res.ok) {
      const data = await res.json();
      setAuditLogs(data.overrides || []);
    }
  }, [apiHeaders]);

  useEffect(() => {
    loadComparisons();
  }, [loadComparisons]);

  useEffect(() => {
    if (activeTab === "business") {
      loadHistory();
      loadUsage();
      loadWebhooks();
    } else if (activeTab === "admin") {
      loadAuditLogs();
    }
  }, [activeTab, loadHistory, loadUsage, loadWebhooks, loadAuditLogs]);

  const handleSyncAll = async () => {
    setSyncing(true);
    setOvFeedback(null);
    try {
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (adminToken.trim()) {
        headers.Authorization = `Bearer ${adminToken.trim()}`;
      }
      const res = await fetch("/api/v1/scheduler/sync", {
        method: "POST",
        headers,
        body: JSON.stringify({}),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setOvFeedback({
          ok: false,
          text: data.error || `Sync failed (HTTP ${res.status})`,
        });
        return;
      }
      const count = Array.isArray(data.results) ? data.results.length : 0;
      setOvFeedback({
        ok: true,
        text: `Synced ${count} live committee adapters successfully.`,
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
      setTimeout(() => {
        loadUsage();
        loadWebhooks();
      }, 200);
    }
  };

  const handleCreateWebhook = async (e: React.FormEvent) => {
    e.preventDefault();
    setWhBusy(true);
    setWhFeedback(null);
    setWhCreatedSecret(null);
    try {
      const res = await fetch("/api/v1/webhooks", {
        method: "POST",
        headers: apiHeaders(),
        body: JSON.stringify({
          url: whUrl.trim(),
          committeeSlugs: whCommittee === "all" ? [] : [whCommittee],
          events: ["month.confirmed", "month.override"],
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setWhFeedback({ ok: false, text: data.error || `Failed (HTTP ${res.status})` });
      } else {
        setWhCreatedSecret(data.signingSecret);
        setWhUrl("");
        setWhFeedback({ ok: true, text: `Webhook registered for ${data.url}.` });
        await Promise.all([loadWebhooks(), loadUsage()]);
      }
    } finally {
      setWhBusy(false);
    }
  };

  const handleTestWebhook = async (id: number) => {
    setWhBusy(true);
    setWhFeedback(null);
    try {
      const res = await fetch(`/api/v1/webhooks/${id}/test`, {
        method: "POST",
        headers: apiHeaders(),
      });
      const data = await res.json().catch(() => ({}));
      if (data.success) {
        setWhFeedback({
          ok: true,
          text: `Delivered signed test event to ${data.url} (HTTP ${data.statusCode}).`,
        });
      } else {
        setWhFeedback({
          ok: false,
          text: `Test delivery to ${data.url ?? "endpoint"} failed: ${data.errorMessage || `HTTP ${data.statusCode ?? res.status}`}`,
        });
      }
      await loadWebhooks();
    } finally {
      setWhBusy(false);
    }
  };

  const handleDeleteWebhook = async (id: number) => {
    const res = await fetch(`/api/v1/webhooks/${id}`, {
      method: "DELETE",
      headers: apiHeaders(),
    });
    if (res.ok) {
      await loadWebhooks();
    }
  };

  const handleAdminOverride = async (e: React.FormEvent) => {
    e.preventDefault();
    setOvSubmitting(true);
    setOvFeedback(null);
    try {
      const res = await fetch("/api/v1/admin/override", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${adminToken.trim()}`,
        },
        body: JSON.stringify({
          source: ovSource,
          hijriYear: Number(ovYear),
          hijriMonth: Number(ovMonth),
          gregorianStart: ovGregorianStart,
          sightingStatus: ovStatus,
          sightingLocation: ovLocation.trim() || null,
          evidenceUrl: ovEvidenceUrl.trim() || undefined,
          actor: ovActor.trim() || "committee-verifier",
          reason: ovReason.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setOvFeedback({ ok: false, text: json.error || "Override rejected" });
      } else {
        setOvFeedback({
          ok: true,
          text: `Recorded verified override for ${ovSource} (${HIJRI_MONTHS[ovMonth - 1]} ${ovYear} AH starting ${ovGregorianStart}).`,
        });
        setOvReason("");
        await Promise.all([loadComparisons(), loadAuditLogs()]);
      }
    } finally {
      setOvSubmitting(false);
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
  const widgetSnippet = `<div id="truehijri-widget" data-source="${widgetSource}" data-theme="${widgetTheme}"></div>
<script>
  fetch("${window.location.origin}/api/${widgetSource === "chicago-hilal" || widgetSource === "umm-al-qura" ? "oss/v1/current" : "v1/history/convert"}?source=${widgetSource}&includeCalculatedReference=${widgetShowCalc}")
    .then(r => r.json())
    .then(d => {
      document.getElementById("truehijri-widget").innerText =
        d.hijriDate ? d.hijriDate.formatted + " (" + d.committeeName + ")" : "Pending 29th-night sighting";
    });
</script>`;

  const copyWidgetCode = () => {
    navigator.clipboard?.writeText(widgetSnippet);
    setCopiedWidget(true);
    setTimeout(() => setCopiedWidget(false), 1800);
  };

  const inputCls =
    "px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/40";
  const cardCls =
    "bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs";

  if (showStory) {
    return (
      <StoryPage
        onLaunchApp={(tab) => {
          if (tab) setActiveTab(tab);
          setShowStory(false);
          if (typeof window !== "undefined") {
            window.history.replaceState({}, "", tab === "docs" ? "/docs" : "/app");
            window.scrollTo({ top: 0, behavior: "smooth" });
          }
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors">
      {/* Top Hero Header */}
      <header className="bg-slate-950 dark:bg-slate-900/95 text-white border-b border-emerald-900/40 dark:border-slate-800">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <img
                src="/truehijri-logo.svg"
                alt="TrueHijri optical crescent logo"
                className="w-12 h-12 rounded-xl shadow-md ring-1 ring-emerald-400/30 shrink-0"
              />
              <div>
                <div className="flex items-center gap-2.5 flex-wrap">
                  <h1 className="text-xl sm:text-2xl font-bold tracking-tight">
                    TrueHijri
                  </h1>
                  <span className="text-xs font-medium px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                    Sunnah Moon-Sighting API
                  </span>
                </div>
                <p className="text-sm text-slate-300 mt-1 max-w-2xl">
                  Other Hijri services rely on calculated tables. TrueHijri follows the Sunnah moonsighting method directly from regional committees — zero manual day offsets, zero silent fallbacks.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs px-2.5 py-1 rounded-lg bg-slate-900 dark:bg-slate-950 border border-slate-800 text-slate-300">
                Free Tier: <strong className="text-emerald-300">2 sources (Open)</strong>
              </span>
              <span className="text-xs px-2.5 py-1 rounded-lg bg-slate-900 dark:bg-slate-950 border border-slate-800 text-slate-300">
                Premium: <strong className="text-amber-300">16 sources + History</strong>
              </span>
              <button
                onClick={() => {
                  setShowStory(true);
                  if (typeof window !== "undefined") {
                    window.history.replaceState({}, "", "/");
                    window.scrollTo({ top: 0 });
                  }
                }}
                className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-200 border border-emerald-400/30 transition cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                Our Story
              </button>
              <button
                onClick={() => setDarkMode((d) => !d)}
                aria-label="Toggle dark mode"
                className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 transition cursor-pointer"
              >
                {darkMode ? <Sun className="w-3.5 h-3.5 text-amber-300" /> : <Moon className="w-3.5 h-3.5 text-emerald-300" />}
                {darkMode ? "Light" : "Dark"}
              </button>
            </div>
          </div>

          {/* Navigation Tabs */}
          <nav className="flex gap-2 mt-6 overflow-x-auto pb-1">
            {[
              { id: "explorer", label: "Committee Explorer", icon: Compass },
              { id: "widget", label: "Embeddable Widget", icon: LayoutGrid },
              { id: "business", label: "Business Converter & Metering", icon: Building2 },
              { id: "docs", label: "API Docs & Playground", icon: Code2 },
              { id: "admin", label: "Admin Override", icon: ShieldAlert },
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
                      : "bg-slate-900/70 dark:bg-slate-950/70 text-slate-300 hover:bg-slate-800 hover:text-white"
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
            <div className={`${cardCls} p-4 space-y-3`}>
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 p-0.5 bg-slate-100 dark:bg-slate-800/80">
                    <button
                      type="button"
                      onClick={() => {
                        setDateMode("live_regional");
                        setSelectedDate(getTodayIsoInTimeZone(userTimeZone));
                      }}
                      className={`text-xs font-semibold px-2.5 py-1.5 rounded-md transition cursor-pointer ${
                        dateMode === "live_regional"
                          ? "bg-emerald-600 text-white shadow-xs"
                          : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                      }`}
                    >
                      Live Regional Time
                    </button>
                    <button
                      type="button"
                      onClick={() => setDateMode("fixed_date")}
                      className={`text-xs font-semibold px-2.5 py-1.5 rounded-md transition cursor-pointer ${
                        dateMode === "fixed_date"
                          ? "bg-slate-900 dark:bg-slate-700 text-white shadow-xs"
                          : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                      }`}
                    >
                      Fixed Date
                    </button>
                  </div>

                  <input
                    type="date"
                    value={selectedDate}
                    onChange={(e) => {
                      setSelectedDate(e.target.value);
                      setDateMode("fixed_date");
                    }}
                    className={inputCls}
                  />

                  <button
                    type="button"
                    onClick={() => {
                      setSelectedDate("2025-03-31");
                      setDateMode("fixed_date");
                    }}
                    className="text-xs px-2.5 py-1.5 rounded-md bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer"
                  >
                    Eid al-Fitr 1446
                  </button>

                  <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300 cursor-pointer ml-1">
                    <input
                      type="checkbox"
                      checked={afterMaghrib}
                      onChange={(e) => setAfterMaghrib(e.target.checked)}
                      className="rounded border-slate-300 dark:border-slate-700 accent-emerald-600"
                    />
                    After Maghrib (+1 day)
                  </label>
                </div>

                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/60 text-xs font-medium text-emerald-700 dark:text-emerald-300 shrink-0">
                  <Clock className="w-3.5 h-3.5" />
                  Auto-synced via 29th-night scheduler
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Your Timezone:
                  </span>
                  <select
                    value={userTimeZone}
                    onChange={(e) => {
                      const tz = e.target.value;
                      setUserTimeZone(tz);
                      if (dateMode === "live_regional") {
                        setSelectedDate(getTodayIsoInTimeZone(tz));
                      }
                    }}
                    className="text-xs px-2.5 py-1 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200"
                  >
                    {!COMMON_TIMEZONES.includes(detectedTimeZone) && (
                      <option value={detectedTimeZone}>
                        {detectedTimeZone} (Auto-detected)
                      </option>
                    )}
                    {COMMON_TIMEZONES.map((tz) => (
                      <option key={tz} value={tz}>
                        {tz === detectedTimeZone ? `${tz} (Auto-detected)` : tz}
                      </option>
                    ))}
                  </select>
                  <span className="text-slate-500 dark:text-slate-400">
                    {formatNowInTimeZone(userTimeZone)}
                  </span>
                </div>
                <span className="text-slate-500 dark:text-slate-400">
                  {dateMode === "live_regional"
                    ? "Each committee card reflects its own local calendar date right now."
                    : `Comparing all committees on fixed Gregorian date ${selectedDate}.`}
                </span>
              </div>
            </div>

            {/* Location Search + Sighting Method & Horizon Filter Chips */}
            <div className={`${cardCls} p-4 space-y-3.5`}>
              <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={locationQuery}
                    onChange={(e) => setLocationQuery(e.target.value)}
                    placeholder="Search by city, country, continent, or committee (e.g. London, Cairo, Chicago, Africa, Malaysia)..."
                    className="w-full pl-9 pr-8 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                  />
                  {locationQuery && (
                    <button
                      onClick={() => setLocationQuery("")}
                      aria-label="Clear location search"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 shrink-0">
                  <span>
                    Showing <strong className="text-slate-900 dark:text-white">{filteredComparisons.length}</strong> of{" "}
                    {comparisons.length}
                  </span>
                  {hasActiveFilters && (
                    <button
                      onClick={() => {
                        setLocationQuery("");
                        setRegionFilter("all");
                        setMethodFilter("all");
                        setScopeFilter("all");
                      }}
                      className="px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-medium cursor-pointer"
                    >
                      Reset filters
                    </button>
                  )}
                </div>
              </div>

              {/* Continent / Region Chips */}
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400 mr-1">
                  <MapPin className="w-3 h-3" /> Region:
                </span>
                {[
                  { id: "all", label: "All Regions" },
                  { id: "north_america", label: "North America" },
                  { id: "uk_europe", label: "UK & Europe" },
                  { id: "africa", label: "Africa" },
                  { id: "middle_east", label: "Middle East" },
                  { id: "asia_pacific_all", label: "Asia-Pacific" },
                ].map((chip) => (
                  <button
                    key={chip.id}
                    onClick={() => setRegionFilter(chip.id)}
                    className={`text-xs px-2.5 py-1 rounded-full font-medium transition cursor-pointer ${
                      regionFilter === chip.id
                        ? "bg-emerald-600 text-white shadow-xs"
                        : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                    }`}
                  >
                    {chip.label}
                  </button>
                ))}
              </div>

              {/* Method & Horizon Chips */}
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mr-1">
                  Method:
                </span>
                {[
                  { id: "all", label: "All Methods" },
                  { id: "physical_sighting", label: "Physical Sighting" },
                  { id: "rukyat_criteria", label: "Rukyat + MABIMS" },
                  { id: "calculated", label: "Calculated" },
                ].map((chip) => (
                  <button
                    key={chip.id}
                    onClick={() => setMethodFilter(chip.id)}
                    className={`text-xs px-2.5 py-1 rounded-full font-medium transition cursor-pointer ${
                      methodFilter === chip.id
                        ? "bg-slate-900 dark:bg-emerald-500 text-white dark:text-slate-950 shadow-xs"
                        : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                    }`}
                  >
                    {chip.label}
                  </button>
                ))}

                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 ml-2 mr-1">
                  Horizon:
                </span>
                {[
                  { id: "all", label: "All Horizons" },
                  { id: "local", label: "Local" },
                  { id: "national", label: "National" },
                  { id: "continental", label: "Continental" },
                  { id: "regional", label: "Regional / MOU" },
                ].map((chip) => (
                  <button
                    key={chip.id}
                    onClick={() => setScopeFilter(chip.id)}
                    className={`text-xs px-2.5 py-1 rounded-full font-medium transition cursor-pointer ${
                      scopeFilter === chip.id
                        ? "bg-indigo-600 text-white shadow-xs"
                        : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                    }`}
                  >
                    {chip.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Committee Cards Grid */}
            {loadingCompare ? (
              <div className="text-center py-16 text-slate-500 dark:text-slate-400">
                Loading verified committee sighting data...
              </div>
            ) : filteredComparisons.length === 0 ? (
              <div className={`${cardCls} p-10 text-center space-y-2`}>
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  No committees match your current filters.
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Try clearing your search or switching Region, Method, or Horizon filters.
                </p>
                <button
                  onClick={() => {
                    setLocationQuery("");
                    setRegionFilter("all");
                    setMethodFilter("all");
                    setScopeFilter("all");
                  }}
                  className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-medium hover:bg-emerald-500 cursor-pointer"
                >
                  Show all {comparisons.length} committees
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredComparisons.map((item) => {
                  const isPending = !item.hijriDate;
                  const diff = item.calculatedReference?.dayDifference ?? 0;
                  const isNonCalc = item.methodology !== "calculated";
                  const is29thNight =
                    isNonCalc &&
                    !isPending &&
                    (item.hijriDate?.day === 29 ||
                      item.pollingWindow?.windowState === "active_29th");
                  const isSighted =
                    isNonCalc &&
                    !isPending &&
                    !item.provisional &&
                    item.monthStatus.sightingStatus === "sighted";
                  const isNotSighted30 =
                    isNonCalc &&
                    !isPending &&
                    !item.provisional &&
                    item.monthStatus.sightingStatus === "not_sighted_30_days";
                  const isFreshNewMonth =
                    isNonCalc &&
                    !isPending &&
                    !item.provisional &&
                    (item.hijriDate?.day === 1 || item.hijriDate?.day === 2);

                  const cardGlowCls = is29thNight
                    ? "border-amber-400/70 dark:border-amber-500/50 ring-1 ring-amber-400/40 shadow-[0_0_26px_-6px_rgba(251,191,36,0.38)]"
                    : isFreshNewMonth && isSighted
                      ? "border-emerald-400/70 dark:border-emerald-500/50 ring-1 ring-emerald-400/40 shadow-[0_0_26px_-6px_rgba(16,185,129,0.35)]"
                      : isFreshNewMonth && isNotSighted30
                        ? "border-indigo-400/60 dark:border-indigo-500/50 ring-1 ring-indigo-400/35 shadow-[0_0_24px_-6px_rgba(129,140,248,0.32)]"
                        : "hover:border-emerald-400 dark:hover:border-emerald-600";

                  return (
                    <div
                      key={item.source}
                      className={`${cardCls} ${cardGlowCls} p-5 flex flex-col justify-between gap-4 transition`}
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span
                                className={`text-[11px] font-semibold uppercase px-2 py-0.5 rounded-full ${
                                  item.tier === "oss"
                                    ? "bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800"
                                    : "bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800"
                                }`}
                              >
                                {item.tier === "oss" ? "Free + Premium" : "Premium"}
                              </span>
                              <span
                                className={`text-[11px] font-medium px-2 py-0.5 rounded-full ${
                                  (METHODOLOGY_META[item.methodology] ?? METHODOLOGY_META.physical_sighting).cls
                                }`}
                              >
                                {(METHODOLOGY_META[item.methodology] ?? METHODOLOGY_META.physical_sighting).label}
                              </span>
                              {item.sightingScope && (
                                <span
                                  title={item.criteriaSummary}
                                  className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800/70"
                                >
                                  {SCOPE_LABELS[item.sightingScope] ?? item.sightingScope}
                                </span>
                              )}
                              {item.opticalAidPolicy && (
                                <span
                                  title={item.criteriaSummary}
                                  className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                                >
                                  {OPTICAL_LABELS[item.opticalAidPolicy] ?? item.opticalAidPolicy}
                                </span>
                              )}
                            </div>
                            <h3 className="font-semibold text-slate-900 dark:text-white mt-2 leading-snug">
                              {item.committeeName}
                            </h3>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                              {item.timezone}
                              {item.committeeLocalTime ? ` · Local: ${item.committeeLocalTime}` : ""}
                              {" · "}
                              {item.monthsArchived} verified months
                            </p>
                            {item.criteriaSummary && (
                              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
                                {item.criteriaSummary}
                              </p>
                            )}
                          </div>
                        </div>

                        {/* Date Display */}
                        <div
                          className={`mt-4 p-3.5 rounded-lg border ${
                            isPending
                              ? "bg-amber-50/70 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800/70"
                              : item.provisional
                                ? "bg-amber-950/90 text-white border-amber-600/70"
                                : "bg-slate-950 text-white border-slate-800"
                          }`}
                        >
                          {isPending ? (
                            <div className="flex items-start gap-2 text-amber-900 dark:text-amber-200">
                              <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0 text-amber-600 dark:text-amber-400" />
                              <div>
                                <div className="text-sm font-semibold">
                                  Pending Committee Announcement
                                </div>
                                <div className="text-xs text-amber-800 dark:text-amber-300/90 mt-0.5">
                                  <code>fallbackUsed: false</code> — never silently substitutes Saudi calculated dates.
                                </div>
                              </div>
                            </div>
                          ) : (
                            <>
                              <div className="flex items-center justify-between gap-2">
                                <div
                                  className={`text-xs font-medium uppercase tracking-wider ${
                                    item.provisional ? "text-amber-300" : "text-emerald-300"
                                  }`}
                                >
                                  {item.provisional
                                    ? "Tentative · Pending 29th Sighting"
                                    : "Verified Hijri Date"}
                                </div>
                                <span className="text-[11px] text-slate-400 font-mono">
                                  {item.gregorianDate}
                                </span>
                              </div>
                              <div className="flex items-center justify-between gap-2 mt-1">
                                <div className="text-lg font-bold">
                                  {item.hijriDate!.formatted}
                                </div>
                                {is29thNight ? (
                                  <span
                                    title="Active 29th-night crescent watch in this committee's timezone"
                                    className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-400/15 text-amber-300 border border-amber-400/40 shrink-0"
                                  >
                                    <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
                                    29th Night
                                  </span>
                                ) : isSighted ? (
                                  <span
                                    title="This month began after a confirmed crescent sighting on the prior 29th night"
                                    className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full bg-emerald-400/15 text-emerald-300 border border-emerald-400/35 shrink-0"
                                  >
                                    <Moon className="w-3 h-3 fill-emerald-300/40" />
                                    Started: Sighted
                                  </span>
                                ) : isNotSighted30 ? (
                                  <span
                                    title="Crescent was not sighted on the prior 29th night, so the previous month completed 30 days before this month began"
                                    className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full bg-indigo-400/15 text-indigo-200 border border-indigo-400/35 shrink-0"
                                  >
                                    <Moon className="w-3 h-3 opacity-70" />
                                    Started: After 30d
                                  </span>
                                ) : null}
                              </div>
                              {item.provisional && item.provisionalReason && (
                                <p className="text-[11px] text-amber-200/90 mt-1 leading-snug">
                                  {item.provisionalReason}
                                </p>
                              )}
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
                                      : diff > 0
                                        ? `${diff}d ahead of Umm al-Qura`
                                        : `${Math.abs(diff)}d behind Umm al-Qura`}
                                  </span>
                                )}
                              </div>
                            </>
                          )}
                        </div>
                      </div>

                      {/* Footer Metadata & Polling State */}
                      <div className="space-y-2 text-xs text-slate-600 dark:text-slate-400 border-t border-slate-100 dark:border-slate-800 pt-3">
                        <div className="flex items-center justify-between">
                          <span className="flex items-center gap-1.5">
                            <Clock className="w-3.5 h-3.5 text-slate-400" />
                            Next 29th night:
                          </span>
                          <span className="font-medium text-slate-900 dark:text-slate-200">
                            {item.monthStatus.next29thEvening ?? "Awaiting sync"}
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span>29th-Night Scheduler:</span>
                          <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                            {item.pollingWindow?.windowState ?? "dormant"}
                          </span>
                        </div>
                        {item.monthStatus.announcementUrl && (
                          <a
                            href={item.monthStatus.announcementUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 hover:text-emerald-800 dark:hover:text-emerald-300 font-medium pt-1"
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
            <div className={`${cardCls} p-6 space-y-5`}>
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  Embeddable Hijri Date Widget
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                  Drop an automatically updating, committee-verified Hijri date card onto any mosque website, Islamic school portal, or business app.
                </p>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                    Moon Sighting Source
                  </label>
                  <select
                    value={widgetSource}
                    onChange={(e) => setWidgetSource(e.target.value)}
                    className={`w-full ${inputCls}`}
                  >
                    {comparisons.map((c) => (
                      <option key={c.source} value={c.source}>
                        {c.committeeName} ({c.tier === "oss" ? "Free Tier" : "Premium"})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                    Widget Theme
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {(["midnight", "emerald", "light"] as const).map((t) => (
                      <button
                        key={t}
                        onClick={() => setWidgetTheme(t)}
                        className={`px-3 py-2 rounded-lg text-sm font-medium capitalize border cursor-pointer ${
                          widgetTheme === t
                            ? "border-emerald-600 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-300"
                            : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                        }`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>

                <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={widgetShowCalc}
                    onChange={(e) => setWidgetShowCalc(e.target.checked)}
                    className="rounded border-slate-300 dark:border-slate-700 accent-emerald-600"
                  />
                  Show calculated (Umm al-Qura) comparison badge
                </label>
              </div>

              {/* Copyable Snippet */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Embed Snippet
                  </span>
                  <button
                    onClick={copyWidgetCode}
                    className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:text-emerald-800 cursor-pointer"
                  >
                    {copiedWidget ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedWidget ? "Copied!" : "Copy HTML"}
                  </button>
                </div>
                <pre className="p-3.5 rounded-lg bg-slate-950 border border-slate-800 text-emerald-200 text-xs overflow-x-auto leading-relaxed">
                  {widgetSnippet}
                </pre>
              </div>
            </div>

            {/* Live Widget Preview */}
            <div className="bg-slate-200/70 dark:bg-slate-900/70 rounded-xl border border-slate-300 dark:border-slate-800 p-8 flex flex-col items-center justify-center">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-4">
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
              <div className={`${cardCls} p-4`}>
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Active API Key
                </div>
                <div className="font-mono text-sm font-bold text-slate-900 dark:text-white mt-1 truncate">
                  {usage?.apiKey.keyPrefix ?? "hl_demo_buil"}...
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {usage?.apiKey.organizationName ?? "BuildGood Hackathon Demo"}
                </div>
              </div>
              <div className={`${cardCls} p-4`}>
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Metered Requests
                </div>
                <div className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
                  {usage?.summary.totalRequests ?? 0}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {usage?.summary.totalBillableUnits ?? 0} billable units
                </div>
              </div>
              <div className={`${cardCls} p-4`}>
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Simulated Cost ($0.50/1k)
                </div>
                <div className="text-2xl font-bold text-emerald-700 dark:text-emerald-400 mt-1">
                  ${(usage?.summary.simulatedCostUsd ?? 0).toFixed(4)}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Simulated billing (no real charges)
                </div>
              </div>
              <div className={`${cardCls} p-4`}>
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Mint Paid API Key
                </div>
                <form onSubmit={handleMintKey} className="mt-1.5 flex gap-1.5">
                  <input
                    type="text"
                    value={newOrgName}
                    onChange={(e) => setNewOrgName(e.target.value)}
                    placeholder="Business name..."
                    className="w-full px-2.5 py-1 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 text-xs"
                  />
                  <button
                    type="submit"
                    className="px-2.5 py-1 rounded-md bg-emerald-600 text-white text-xs font-medium hover:bg-emerald-700 cursor-pointer shrink-0"
                  >
                    <KeyRound className="w-3.5 h-3.5" />
                  </button>
                </form>
                {mintedKey && (
                  <div className="text-[11px] font-mono text-emerald-700 dark:text-emerald-400 mt-1 truncate">
                    Active: {mintedKey}
                  </div>
                )}
              </div>
            </div>

            {/* Batch Business Date Backfill */}
            <div className={`${cardCls} p-6 space-y-4`}>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                    Business Historical Date Backfill (Batch API)
                  </h2>
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    Retroactively convert past invoices, payroll, or zakat records using 2–3 years of verified committee sightings.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={bizSource}
                    onChange={(e) => setBizSource(e.target.value)}
                    className={inputCls}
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
                      className={`col-span-3 font-mono ${inputCls}`}
                    />
                    <input
                      value={row.label}
                      onChange={(e) => {
                        const next = [...batchRows];
                        next[idx] = { ...next[idx], label: e.target.value };
                        setBatchRows(next);
                      }}
                      placeholder="Description"
                      className={`col-span-5 ${inputCls}`}
                    />
                    <input
                      type="date"
                      value={row.gregorianDate}
                      onChange={(e) => {
                        const next = [...batchRows];
                        next[idx] = { ...next[idx], gregorianDate: e.target.value };
                        setBatchRows(next);
                      }}
                      className={`col-span-3 ${inputCls}`}
                    />
                    <button
                      onClick={() => setBatchRows(batchRows.filter((_, i) => i !== idx))}
                      className="col-span-1 p-1.5 text-slate-400 hover:text-rose-500 cursor-pointer"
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
                  className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:underline pt-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Business Record
                </button>
              </div>

              {batchResults && (
                <div className="mt-4 border-t border-slate-200 dark:border-slate-800 pt-4">
                  <div className="flex items-center justify-between mb-2 text-xs text-slate-600 dark:text-slate-400">
                    <span className="font-semibold text-slate-900 dark:text-white">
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
                        <tr className="border-b border-slate-200 dark:border-slate-800 text-xs uppercase text-slate-500 dark:text-slate-400">
                          <th className="py-2 pr-3">ID</th>
                          <th className="py-2 pr-3">Gregorian</th>
                          <th className="py-2 pr-3">Committee Hijri Date</th>
                          <th className="py-2 pr-3">Umm al-Qura Ref</th>
                          <th className="py-2">Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {batchResults.map((r) => (
                          <tr key={r.id} className="border-b border-slate-100 dark:border-slate-800/70">
                            <td className="py-2 pr-3 font-mono text-xs">{r.id}</td>
                            <td className="py-2 pr-3">{r.gregorianDate}</td>
                            <td className="py-2 pr-3 font-semibold text-slate-900 dark:text-white">
                              {r.hijriDate?.formatted ?? "Outside verified archive"}
                            </td>
                            <td className="py-2 pr-3 text-slate-600 dark:text-slate-400">
                              {r.calculatedReference?.formatted ?? "—"}
                            </td>
                            <td className="py-2">
                              <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300">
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
            <div className={`${cardCls} p-6`}>
              <h3 className="text-base font-bold text-slate-900 dark:text-white mb-1">
                Verified Public Sighting Archive ({bizSource})
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
                Stored in PostgreSQL with full source URLs and 29 vs. 30-day cycle lengths.
              </p>
              {loadingHistory ? (
                <div className="text-sm text-slate-500 dark:text-slate-400 py-6">Loading archived months...</div>
              ) : historyMonths.length === 0 ? (
                <div className="text-sm text-slate-500 dark:text-slate-400 py-6">
                  No automated archive rows stored yet for this committee — use Admin Override or sync adapters.
                </div>
              ) : (
                <div className="overflow-x-auto max-h-80 overflow-y-auto">
                  <table className="w-full text-sm text-left border-collapse">
                    <thead className="sticky top-0 bg-white dark:bg-slate-900">
                      <tr className="border-b border-slate-200 dark:border-slate-800 text-xs uppercase text-slate-500 dark:text-slate-400">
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
                          className="border-b border-slate-100 dark:border-slate-800/70"
                        >
                          <td className="py-2 pr-3 font-medium">
                            {m.monthName} {m.hijriYear} AH
                          </td>
                          <td className="py-2 pr-3 font-mono text-xs">{m.gregorianStart}</td>
                          <td className="py-2 pr-3">
                            {m.lengthDays ? (
                              <span className="text-xs font-semibold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800">
                                {m.lengthDays} days
                              </span>
                            ) : (
                              <span className="text-xs text-slate-400">Current</span>
                            )}
                          </td>
                          <td className="py-2 pr-3 text-xs text-slate-600 dark:text-slate-400">
                            {m.sightingStatus}
                            {m.sightingLocation ? ` (${m.sightingLocation})` : ""}
                          </td>
                          <td className="py-2">
                            {m.announcementUrl && (
                              <a
                                href={m.announcementUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="text-xs text-emerald-700 dark:text-emerald-400 hover:underline inline-flex items-center gap-1"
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

            {/* Push Webhooks (29th-Night Automation) */}
            <div className={`${cardCls} p-6 space-y-4`}>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-emerald-500" />
                    Push Webhooks (29th-Night Automation)
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Register an HTTPS endpoint to receive HMAC-SHA256 signed <code>month.confirmed</code> and <code>month.override</code> events automatically the moment a committee announces a new lunar month.
                  </p>
                </div>
                <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/70 self-start">
                  X-TrueHijri-Signature
                </span>
              </div>

              <form onSubmit={handleCreateWebhook} className="grid grid-cols-1 md:grid-cols-12 gap-3">
                <input
                  type="url"
                  required
                  value={whUrl}
                  onChange={(e) => setWhUrl(e.target.value)}
                  placeholder="https://your-app.example.com/webhooks/truehijri"
                  className={`md:col-span-6 ${inputCls}`}
                />
                <select
                  value={whCommittee}
                  onChange={(e) => setWhCommittee(e.target.value)}
                  className={`md:col-span-4 ${inputCls}`}
                >
                  <option value="all">All 18 Committees</option>
                  {comparisons.map((c) => (
                    <option key={c.source} value={c.source}>
                      {c.committeeName} ({c.source})
                    </option>
                  ))}
                </select>
                <button
                  type="submit"
                  disabled={whBusy}
                  className="md:col-span-2 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold disabled:opacity-50 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  Subscribe
                </button>
              </form>

              {whFeedback && (
                <div
                  className={`text-xs px-3 py-2 rounded-lg border ${
                    whFeedback.ok
                      ? "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200"
                      : "bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-800 text-red-800 dark:text-red-200"
                  }`}
                >
                  {whFeedback.text}
                </div>
              )}

              {whCreatedSecret && (
                <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs space-y-1">
                  <div className="font-semibold text-amber-900 dark:text-amber-200">
                    One-Time Signing Secret (store this now to verify X-TrueHijri-Signature):
                  </div>
                  <div className="flex items-center justify-between gap-2 font-mono bg-white dark:bg-slate-900 px-2.5 py-1.5 rounded border border-amber-200 dark:border-amber-800/70">
                    <span className="truncate">{whCreatedSecret}</span>
                    <button
                      type="button"
                      onClick={() => {
                        void navigator.clipboard.writeText(whCreatedSecret);
                        setCopiedSlug("wh-secret");
                        setTimeout(() => setCopiedSlug(null), 1500);
                      }}
                      className="text-emerald-700 dark:text-emerald-400 hover:underline shrink-0 cursor-pointer"
                    >
                      {copiedSlug === "wh-secret" ? "Copied" : "Copy"}
                    </button>
                  </div>
                </div>
              )}

              {webhooks.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  No active webhook subscriptions on this API key yet. Add any public HTTPS endpoint (such as webhook.site for testing) and click Send Test.
                </p>
              ) : (
                <div className="space-y-2">
                  {webhooks.map((sub) => (
                    <div
                      key={sub.id}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40"
                    >
                      <div className="min-w-0">
                        <div className="font-mono text-xs font-semibold text-slate-900 dark:text-white truncate">
                          {sub.url}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 flex flex-wrap gap-2">
                          <span>
                            Committees:{" "}
                            {sub.committeeSlugs.length === 0
                              ? "All 18"
                              : sub.committeeSlugs.join(", ")}
                          </span>
                          <span>·</span>
                          <span>Events: {sub.events.join(", ")}</span>
                          <span>·</span>
                          <span className="font-mono">{sub.signingSecretMasked}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          disabled={whBusy}
                          onClick={() => handleTestWebhook(sub.id)}
                          className="text-xs font-medium px-2.5 py-1 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer"
                        >
                          Send Test
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteWebhook(sub.id)}
                          className="p-1.5 rounded-md text-slate-400 hover:text-red-500 cursor-pointer"
                          title="Delete webhook"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {webhookDeliveries.length > 0 && (
                <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                  <div className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                    Recent Webhook Deliveries
                  </div>
                  <div className="space-y-1.5 max-h-40 overflow-y-auto">
                    {webhookDeliveries.slice(0, 8).map((d) => (
                      <div
                        key={d.id}
                        className="flex items-center justify-between text-[11px] font-mono px-2.5 py-1.5 rounded bg-slate-50 dark:bg-slate-950/50 border border-slate-200/70 dark:border-slate-800"
                      >
                        <span className="flex items-center gap-2">
                          <span
                            className={`px-1.5 py-0.5 rounded font-semibold ${
                              d.success
                                ? "bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300"
                                : "bg-red-100 dark:bg-red-950 text-red-700 dark:text-red-300"
                            }`}
                          >
                            {d.statusCode ?? "ERR"}
                          </span>
                          <span>{d.eventType}</span>
                          {d.committeeSlug && (
                            <span className="text-slate-500">({d.committeeSlug})</span>
                          )}
                        </span>
                        <span className="text-slate-500 truncate max-w-[220px]">
                          {d.errorMessage ?? new Date(d.deliveredAt).toLocaleTimeString()}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 4: INTERACTIVE API DOCS & PLAYGROUND */}
        {activeTab === "docs" && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-white dark:bg-slate-900 rounded-xl border border-emerald-200 dark:border-emerald-900/60 p-5 shadow-xs">
                <span className="text-xs font-semibold uppercase px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300">
                  Free Tier (Open Source · MIT)
                </span>
                <h3 className="text-base font-bold mt-2">/api/oss/v1/*</h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                  Self-hostable, zero-database live engine supporting 2 flagship sources (<code>chicago-hilal</code> & <code>umm-al-qura</code>).
                </p>
                <ul className="text-xs font-mono text-slate-700 dark:text-slate-300 mt-3 space-y-1.5">
                  <li>GET /api/oss/v1/health</li>
                  <li>GET /api/oss/v1/sources</li>
                  <li>GET /api/oss/v1/current?source=chicago-hilal</li>
                </ul>
              </div>
              <div className="bg-white dark:bg-slate-900 rounded-xl border border-amber-200 dark:border-amber-900/60 p-5 shadow-xs">
                <span className="text-xs font-semibold uppercase px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300">
                  Premium Tier (Metered)
                </span>
                <h3 className="text-base font-bold mt-2">/api/v1/*</h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                  PostgreSQL-backed tier with 18 regional committees across 5 continents (North America, Europe, Africa, Middle East, Asia-Pacific), 2–3 years of archived history, batch business conversion, signed push webhooks, API keys, and audit-logged overrides.
                </p>
                <ul className="text-xs font-mono text-slate-700 dark:text-slate-300 mt-3 space-y-1.5">
                  <li>GET /api/v1/live/compare (Live Regional or ?date=YYYY-MM-DD)</li>
                  <li>GET /api/v1/history/months?source=chicago-hilal</li>
                  <li>POST /api/v1/history/batch-convert</li>
                  <li>POST /api/v1/webhooks · GET /api/v1/webhooks · POST /api/v1/webhooks/:id/test</li>
                  <li>POST /api/v1/admin/override · POST /api/v1/scheduler/sync (Bearer ADMIN_TOKEN)</li>
                </ul>
              </div>
            </div>

            {/* Push Webhooks & Signature Verification Docs */}
            <div className={`${cardCls} p-6 space-y-3`}>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    Push Webhooks &amp; HMAC-SHA256 Verification
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Subscribe your backend once via <code>POST /api/v1/webhooks</code> (with <code>X-API-Key</code>). When the 29th-night scheduler or an admin override records a new lunar month, TrueHijri pushes a signed JSON payload with <code>X-TrueHijri-Event</code> and <code>X-TrueHijri-Signature: t=&lt;unix&gt;,v1=&lt;hmac_sha256&gt;</code>.
                  </p>
                </div>
                <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800/70 self-start">
                  Premium Tier
                </span>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 text-xs">
                <pre className="p-3.5 rounded-lg bg-slate-950 text-emerald-300 overflow-x-auto leading-relaxed">
{`// Register a webhook (all 16 committees or specific slugs)
POST /api/v1/webhooks
X-API-Key: <your-api-key>
{
  "url": "https://api.yourapp.com/webhooks/truehijri",
  "committeeSlugs": ["chicago-hilal", "new-crescent-uk"],
  "events": ["month.confirmed", "month.override"]
}`}
                </pre>
                <pre className="p-3.5 rounded-lg bg-slate-950 text-sky-300 overflow-x-auto leading-relaxed">
{`// Verify X-TrueHijri-Signature in Node.js
import crypto from "node:crypto";
const sig = req.header("x-truehijri-signature"); // t=...,v1=...
const [, t] = sig.match(/t=(\\d+)/) ?? [];
const [, v1] = sig.match(/v1=([a-f0-9]+)/) ?? [];
const expected = crypto
  .createHmac("sha256", process.env.TRUEHIJRI_WEBHOOK_SECRET)
  .update(\`\${t}.\${rawBody}\`)
  .digest("hex");
const valid = crypto.timingSafeEqual(Buffer.from(v1), Buffer.from(expected));`}
                </pre>
              </div>
            </div>

            {/* Supported Source Slugs Reference */}
            <div className={`${cardCls} p-6 space-y-4`}>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    Supported Source Identifiers (<code>source</code> parameter)
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Pass any exact slug below as <code>?source=&lt;slug&gt;</code> in GET requests or <code>"source": "&lt;slug&gt;"</code> in JSON payloads.
                  </p>
                </div>
                <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 self-start">
                  18 live sources (2 Free + 16 Premium)
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="text-xs uppercase text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                    <tr>
                      <th className="py-2 pr-3">In-Code Slug</th>
                      <th className="py-2 pr-3">Committee / Authority</th>
                      <th className="py-2 pr-3">Region</th>
                      <th className="py-2 pr-3">Tier</th>
                      <th className="py-2">Method</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                    {[
                      {
                        slug: "chicago-hilal",
                        name: "Chicago Hilal Committee",
                        region: "North America (US)",
                        tier: "oss",
                        method: "Physical · Continental Matla (Americas) · Naked eye",
                      },
                      {
                        slug: "umm-al-qura",
                        name: "Umm al-Qura (Reference Baseline)",
                        region: "Saudi Arabia",
                        tier: "oss",
                        method: "Calculated · Makkah meridian baseline",
                      },
                      {
                        slug: "toronto-hilal",
                        name: "Hilal Committee of Metropolitan Toronto",
                        region: "Canada",
                        tier: "paid",
                        method: "Physical · Continental (N. America) · Naked eye",
                      },
                      {
                        slug: "new-crescent-uk",
                        name: "New Crescent Society",
                        region: "United Kingdom",
                        tier: "paid",
                        method: "Physical · Local UK horizon only · Naked eye",
                      },
                      {
                        slug: "wifaqul-ulama-uk",
                        name: "Wifaqul Ulama UK",
                        region: "United Kingdom",
                        tier: "paid",
                        method: "Physical · UK local + Morocco MOU · Naked eye",
                      },
                      {
                        slug: "moonsighting-australia",
                        name: "Moonsighting Australia",
                        region: "Australia",
                        tier: "paid",
                        method: "Physical · National (Australia) · Optical aid OK",
                      },
                      {
                        slug: "indonesia-bmkg",
                        name: "Kemenag RI / BMKG (MABIMS)",
                        region: "Indonesia / SE Asia",
                        tier: "paid",
                        method: "Rukyat + MABIMS criteria (≥3° alt, ≥6.4° elong)",
                      },
                      {
                        slug: "pakistan-ruet",
                        name: "Central Ruet-e-Hilal Committee (MORA)",
                        region: "Pakistan",
                        tier: "paid",
                        method: "Physical · National (Zonal/Central) · Optical aid OK",
                      },
                      {
                        slug: "palestine-darifta",
                        name: "Dar al-Ifta al-Filastiniyah",
                        region: "Palestine / Jerusalem",
                        tier: "paid",
                        method: "Physical · Regional shared (Levant) · Naked eye",
                      },
                      {
                        slug: "morocco-habous",
                        name: "Ministry of Habous & Islamic Affairs",
                        region: "Morocco (Africa)",
                        tier: "paid",
                        method: "Physical · National (270+ sites) · Naked eye",
                      },
                      {
                        slug: "south-africa-wifaq",
                        name: "Wifaqul Ulama South Africa",
                        region: "South Africa (Africa)",
                        tier: "paid",
                        method: "Physical · National (South Africa) · Naked eye",
                      },
                      {
                        slug: "germany-zmd",
                        name: "Zentralrat der Muslime (islam.de)",
                        region: "Germany / Central Europe",
                        tier: "paid",
                        method: "Calculated · KRM / ECFR European standard",
                      },
                      {
                        slug: "chc-usa",
                        name: "Central Hilal Committee of North America",
                        region: "United States",
                        tier: "paid",
                        method: "Physical · National (USA) · Naked eye",
                      },
                      {
                        slug: "egypt-darifta",
                        name: "Dar al-Ifta al-Misriyyah",
                        region: "Egypt (Africa)",
                        tier: "paid",
                        method: "Physical · National + NRIAG check · Optical aid OK",
                      },
                      {
                        slug: "jordan-aliftaa",
                        name: "General Iftaa Department",
                        region: "Jordan (Middle East)",
                        tier: "paid",
                        method: "Physical · National (Jordan) · Optical aid OK",
                      },
                      {
                        slug: "malaysia-jakim",
                        name: "JAKIM e-Solat Official Calendar",
                        region: "Malaysia (SE Asia)",
                        tier: "paid",
                        method: "Rukyat + MABIMS criteria (≥3° alt, ≥6.4° elong)",
                      },
                      {
                        slug: "diyanet-turkey",
                        name: "Diyanet Presidency of Religious Affairs",
                        region: "Turkey & Europe",
                        tier: "paid",
                        method: "Calculated · Global Visibility (Istanbul 2016)",
                      },
                      {
                        slug: "isna-fcna",
                        name: "ISNA / Fiqh Council of North America",
                        region: "North America (US / Canada)",
                        tier: "paid",
                        method: "Calculated · Conjunction <12:00 UTC / Makkah",
                      },
                    ].map((src) => (
                      <tr key={src.slug} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                        <td className="py-2.5 pr-3 whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <code className="text-xs font-mono font-semibold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-emerald-700 dark:text-emerald-300">
                              {src.slug}
                            </code>
                            <button
                              onClick={() => {
                                navigator.clipboard?.writeText(src.slug);
                                setCopiedSlug(src.slug);
                                setTimeout(() => setCopiedSlug(null), 1400);
                              }}
                              title={`Copy ${src.slug}`}
                              className="p-1 rounded text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                            >
                              {copiedSlug === src.slug ? (
                                <Check className="w-3.5 h-3.5 text-emerald-500" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </div>
                        </td>
                        <td className="py-2.5 pr-3 font-medium text-slate-900 dark:text-slate-100">
                          {src.name}
                        </td>
                        <td className="py-2.5 pr-3 text-xs text-slate-600 dark:text-slate-400">
                          {src.region}
                        </td>
                        <td className="py-2.5 pr-3 whitespace-nowrap">
                          <span
                            className={`text-[11px] font-semibold uppercase px-2 py-0.5 rounded-full ${
                              src.tier === "oss"
                                ? "bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300"
                                : "bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300"
                            }`}
                          >
                            {src.tier === "oss" ? "Free Tier" : "Premium"}
                          </span>
                        </td>
                        <td className="py-2.5 text-xs text-slate-600 dark:text-slate-400">
                          {src.method}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Google-SDK Style Multi-Language Code Examples */}
            <ApiCodeExamples />

            {/* Interactive Runner */}
            <div className={`${cardCls} p-6 space-y-4`}>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">Live API Playground</h3>
              <div className="flex flex-wrap items-center gap-3">
                <select
                  value={playEndpoint}
                  onChange={(e) => setPlayEndpoint(e.target.value as typeof playEndpoint)}
                  className={inputCls}
                >
                  <option value="oss-current">Free: GET /api/oss/v1/current</option>
                  <option value="cloud-compare">Premium: GET /api/v1/live/compare</option>
                  <option value="cloud-history">Premium: GET /api/v1/history/months</option>
                  <option value="cloud-convert">Premium: GET /api/v1/history/convert</option>
                </select>

                {playEndpoint !== "cloud-compare" && (
                  <select
                    value={playSource}
                    onChange={(e) => setPlaySource(e.target.value)}
                    className={inputCls}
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
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 dark:bg-emerald-600 text-white text-sm font-medium hover:bg-slate-800 dark:hover:bg-emerald-500 cursor-pointer"
                >
                  <Play className="w-4 h-4" />
                  {playLoading ? "Running..." : "Send Live Request"}
                </button>
              </div>

              <pre className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-emerald-200 text-xs overflow-x-auto max-h-96 leading-relaxed">
                {playOutput || '// Click "Send Live Request" to inspect the real JSON payload from the server.'}
              </pre>
            </div>
          </div>
        )}

        {/* TAB 5: ADMIN OVERRIDE & AUDIT TRAIL */}
        {activeTab === "admin" && (
          <div className="space-y-6">
            <div className={`${cardCls} p-6`}>
              <div className="flex items-start justify-between gap-4 flex-wrap mb-5">
                <div>
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <ShieldAlert className="w-5 h-5 text-amber-500" />
                    Verified Manual Sighting Override
                  </h2>
                  <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                    Correct or enter an official committee announcement when an upstream site changes format or is delayed. Every change is protected by a Bearer token and logged immutably.
                  </p>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={handleSyncAll}
                    disabled={syncing}
                    className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-emerald-600 text-white hover:bg-slate-800 dark:hover:bg-emerald-500 disabled:opacity-50 cursor-pointer"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${syncing ? "animate-spin" : ""}`} />
                    {syncing ? "Syncing Adapters..." : "Sync Live Adapters"}
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      setOvFeedback(null);
                      const res = await fetch("/api/v1/admin/export?format=json", {
                        headers: { Authorization: `Bearer ${adminToken}` },
                      });
                      if (!res.ok) {
                        const err = await res.json().catch(() => ({}));
                        setOvFeedback({
                          ok: false,
                          text: err.error || `Export failed (HTTP ${res.status})`,
                        });
                        return;
                      }
                      const blob = await res.blob();
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement("a");
                      a.href = url;
                      a.download = `truehijri-archive-${new Date().toISOString().slice(0, 10)}.json`;
                      a.click();
                      URL.revokeObjectURL(url);
                    }}
                    className="text-xs font-medium px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer"
                  >
                    Export JSON Backup
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      setOvFeedback(null);
                      const res = await fetch("/api/v1/admin/export?format=csv", {
                        headers: { Authorization: `Bearer ${adminToken}` },
                      });
                      if (!res.ok) {
                        const err = await res.json().catch(() => ({}));
                        setOvFeedback({
                          ok: false,
                          text: err.error || `Export failed (HTTP ${res.status})`,
                        });
                        return;
                      }
                      const blob = await res.blob();
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement("a");
                      a.href = url;
                      a.download = `truehijri-archive-${new Date().toISOString().slice(0, 10)}.csv`;
                      a.click();
                      URL.revokeObjectURL(url);
                    }}
                    className="text-xs font-medium px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer"
                  >
                    Export CSV
                  </button>
                </div>
              </div>

              <form onSubmit={handleAdminOverride} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                    Committee Source
                  </label>
                  <select
                    value={ovSource}
                    onChange={(e) => setOvSource(e.target.value)}
                    className={`w-full ${inputCls}`}
                  >
                    {comparisons.map((c) => (
                      <option key={c.source} value={c.source}>
                        {c.committeeName} ({c.source})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                    Admin Bearer Token
                  </label>
                  <input
                    type="password"
                    value={adminToken}
                    onChange={(e) => setAdminToken(e.target.value)}
                    placeholder="Enter server ADMIN_TOKEN secret"
                    required
                    className={`w-full font-mono ${inputCls}`}
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                      Hijri Year
                    </label>
                    <input
                      type="number"
                      min={1400}
                      max={1500}
                      value={ovYear}
                      onChange={(e) => setOvYear(Number(e.target.value))}
                      required
                      className={`w-full ${inputCls}`}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                      Hijri Month
                    </label>
                    <select
                      value={ovMonth}
                      onChange={(e) => setOvMonth(Number(e.target.value))}
                      className={`w-full ${inputCls}`}
                    >
                      {HIJRI_MONTHS.map((name, i) => (
                        <option key={name} value={i + 1}>
                          {i + 1} — {name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                      1st of Month (Gregorian)
                    </label>
                    <input
                      type="date"
                      value={ovGregorianStart}
                      onChange={(e) => setOvGregorianStart(e.target.value)}
                      required
                      className={`w-full ${inputCls}`}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                      Sighting Outcome
                    </label>
                    <select
                      value={ovStatus}
                      onChange={(e) => setOvStatus(e.target.value as typeof ovStatus)}
                      className={`w-full ${inputCls}`}
                    >
                      <option value="sighted">Sighted (29-day prev month)</option>
                      <option value="not_sighted_30_days">Not Sighted (30-day prev month)</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                    Official Announcement URL
                  </label>
                  <input
                    type="url"
                    value={ovEvidenceUrl}
                    onChange={(e) => setOvEvidenceUrl(e.target.value)}
                    placeholder="https://..."
                    className={`w-full ${inputCls}`}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                    Sighting Location / Authority
                  </label>
                  <input
                    type="text"
                    value={ovLocation}
                    onChange={(e) => setOvLocation(e.target.value)}
                    placeholder="City or committee name"
                    className={`w-full ${inputCls}`}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                    Operator / Actor Name
                  </label>
                  <input
                    type="text"
                    value={ovActor}
                    onChange={(e) => setOvActor(e.target.value)}
                    required
                    className={`w-full ${inputCls}`}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                    Verification Reason (Audit Log)
                  </label>
                  <input
                    type="text"
                    value={ovReason}
                    onChange={(e) => setOvReason(e.target.value)}
                    placeholder="e.g. Official committee press release confirmed 1st of month"
                    minLength={5}
                    required
                    className={`w-full ${inputCls}`}
                  />
                </div>

                <div className="md:col-span-2 flex items-center justify-between gap-4 pt-2">
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    Requires server <code className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800">ADMIN_TOKEN</code> secret (fail-closed when unset).
                  </div>
                  <button
                    type="submit"
                    disabled={ovSubmitting}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold disabled:opacity-50 cursor-pointer"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    {ovSubmitting ? "Recording Override..." : "Apply Verified Override"}
                  </button>
                </div>
              </form>

              {ovFeedback && (
                <div
                  className={`mt-4 p-3.5 rounded-lg text-sm border ${
                    ovFeedback.ok
                      ? "bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200"
                      : "bg-rose-50 dark:bg-rose-950/50 border-rose-200 dark:border-rose-800 text-rose-900 dark:text-rose-200"
                  }`}
                >
                  {ovFeedback.text}
                </div>
              )}
            </div>

            {/* Immutable Audit Log Table */}
            <div className={`${cardCls} p-6`}>
              <h3 className="text-base font-bold text-slate-900 dark:text-white mb-1">
                Immutable Override Audit Log
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
                Every manual intervention records actor, reason, timestamp, evidence URL, and before/after snapshots.
              </p>
              {auditLogs.length === 0 ? (
                <div className="text-sm text-slate-500 dark:text-slate-400 py-6">
                  No manual overrides recorded yet. Submit the form above to test audit-logged corrections.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-slate-800 text-xs uppercase text-slate-500 dark:text-slate-400">
                        <th className="py-2 pr-3">When</th>
                        <th className="py-2 pr-3">Actor</th>
                        <th className="py-2 pr-3">Month Set</th>
                        <th className="py-2 pr-3">Reason</th>
                        <th className="py-2">Proof</th>
                      </tr>
                    </thead>
                    <tbody>
                      {auditLogs.map((a) => (
                        <tr key={a.id} className="border-b border-slate-100 dark:border-slate-800/70">
                          <td className="py-2 pr-3 font-mono text-xs text-slate-500 dark:text-slate-400">
                            {new Date(a.createdAt).toLocaleString()}
                          </td>
                          <td className="py-2 pr-3 font-medium">{a.actor}</td>
                          <td className="py-2 pr-3">
                            {a.newState?.monthName
                              ? `${a.newState.monthName} ${a.newState.hijriYear} AH (${a.newState.gregorianStart})`
                              : `Month #${a.lunarMonthId}`}
                          </td>
                          <td className="py-2 pr-3 text-xs text-slate-600 dark:text-slate-300">
                            {a.reason}
                          </td>
                          <td className="py-2">
                            {a.evidenceUrl ? (
                              <a
                                href={a.evidenceUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="text-xs text-emerald-700 dark:text-emerald-400 hover:underline inline-flex items-center gap-1"
                              >
                                Link <ExternalLink className="w-3 h-3" />
                              </a>
                            ) : (
                              "—"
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
      </main>

      <footer className="max-w-6xl mx-auto px-4 sm:px-6 py-8 mt-8 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
        <span>© 2026 Ali Azfar · TrueHijri</span>
        <span>Open-source core licensed under MIT · Premium Cloud API &amp; regional adapters all rights reserved</span>
      </footer>
    </div>
  );
}
