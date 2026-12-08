import React, { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Code2,
  Compass,
  Database,
  Globe,
  ShieldCheck,
  Sparkles,
  ChevronDown,
} from "lucide-react";

interface StoryPageProps {
  onLaunchApp: (tab?: "explorer" | "docs") => void;
}

function clamp(v: number, min = 0, max = 1) {
  return Math.max(min, Math.min(max, v));
}

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * clamp(t);
}

export function StoryPage({ onLaunchApp }: StoryPageProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const doc = document.documentElement;
        const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
        setProgress(clamp(window.scrollY / maxScroll, 0, 1));
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  // Scroll choreography phases:
  // 0.00 -> 0.22: Solar Gregorian world (warm amber sun, dusk sky)
  // 0.22 -> 0.45: Sun eclipses & morphs into crescent Hilal as sky turns midnight navy
  // 0.45 -> 0.72: Upper & lower eye arcs sweep into frame + center star blooms (TrueHijri Eye)
  // 0.72 -> 1.00: Deep night starfield for Free vs Premium & CTA
  const moonPhase = clamp((progress - 0.14) / 0.24, 0, 1);
  const eyePhase = clamp((progress - 0.42) / 0.22, 0, 1);
  const starOpacity = clamp((progress - 0.16) / 0.22, 0, 1);

  // Sky background interpolation (warm sunset dusk -> deep midnight navy)
  const skyTopR = Math.round(lerp(30, 3, moonPhase));
  const skyTopG = Math.round(lerp(41, 14, moonPhase));
  const skyTopB = Math.round(lerp(79, 39, moonPhase));

  const skyBotR = Math.round(lerp(146, 7, moonPhase));
  const skyBotG = Math.round(lerp(64, 24, moonPhase));
  const skyBotB = Math.round(lerp(34, 38, moonPhase));

  // Eclipse shadow slides downward/inward to carve an upward-cradling golden crescent
  const shadowCx = lerp(168, 100, moonPhase);
  const shadowCy = lerp(38, 86, moonPhase);
  const orbColor =
    moonPhase < 0.5
      ? `rgb(${Math.round(lerp(251, 255, moonPhase * 2))}, ${Math.round(
          lerp(191, 204, moonPhase * 2),
        )}, ${Math.round(lerp(36, 100, moonPhase * 2))})`
      : "#FFCC64";

  const sunRaysOpacity = clamp(1 - moonPhase * 1.8, 0, 1);
  // Top and bottom eyelids sweep smoothly into frame as eyePhase goes 0 -> 1
  const topLidOffsetY = lerp(-46, 0, eyePhase);
  const bottomLidOffsetY = lerp(46, 0, eyePhase);
  const centerStarScale = lerp(0.2, 1, eyePhase);

  return (
    <div
      ref={containerRef}
      className="relative min-h-screen text-slate-100 selection:bg-emerald-500/30"
      style={{
        background: `linear-gradient(180deg, rgb(${skyTopR},${skyTopG},${skyTopB}) 0%, rgb(${skyBotR},${skyBotG},${skyBotB}) 100%)`,
        transition: "background 120ms linear",
      }}
    >
      {/* Fixed Top Navigation */}
      <header className="fixed top-0 inset-x-0 z-40 backdrop-blur-md bg-slate-950/60 border-b border-white/10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <img
              src="/truehijri-logo.svg"
              alt="TrueHijri logo"
              className="w-8 h-8 rounded-lg ring-1 ring-emerald-400/30"
            />
            <span className="font-bold tracking-tight text-white">TrueHijri</span>
            <span className="hidden sm:inline-block text-[11px] font-medium px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-400/25">
              BuildGood Story
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => onLaunchApp("docs")}
              className="text-xs font-medium px-3 py-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition cursor-pointer"
            >
              API Docs
            </button>
            <button
              onClick={() => onLaunchApp("explorer")}
              className="inline-flex items-center gap-1.5 text-xs font-semibold px-3.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 transition cursor-pointer"
            >
              Launch Live App <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
        {/* Scroll progress bar */}
        <div className="h-0.5 bg-white/5">
          <div
            className="h-full bg-gradient-to-r from-amber-400 via-emerald-400 to-teal-300"
            style={{ width: `${Math.round(progress * 100)}%` }}
          />
        </div>
      </header>

      {/* Fixed Ambient Celestial Stage (Sun -> Crescent Moon -> Optical Telescope Reticle) */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0 flex items-center justify-center">
        {/* Subtle starfield that fades in as the sun becomes the moon */}
        <svg
          className="absolute inset-0 w-full h-full"
          style={{ opacity: starOpacity * 0.75 }}
          aria-hidden="true"
        >
          {[
            [12, 18, 1.5],
            [24, 32, 1],
            [78, 15, 1.8],
            [86, 28, 1.2],
            [68, 42, 1],
            [18, 68, 1.4],
            [82, 74, 1.6],
            [35, 14, 1.2],
            [91, 56, 1.3],
            [8, 48, 1.1],
            [52, 12, 1.5],
            [44, 84, 1.2],
            [72, 86, 1.1],
            [29, 79, 1.6],
          ].map(([x, y, r], i) => (
            <circle key={i} cx={`${x}%`} cy={`${y}%`} r={r} fill="#e2e8f0" opacity={0.65} />
          ))}
        </svg>

        {/* Central Animated Celestial Orb (Sun -> Hilal -> Lens Reticle) */}
        <div
          className="relative w-72 h-72 sm:w-96 sm:h-96 opacity-30 sm:opacity-40 transition-transform duration-150"
          style={{
            transform: `translateY(${lerp(-18, 8, progress)}px) scale(${lerp(1.08, 0.94, progress)})`,
          }}
        >
          <svg viewBox="0 0 200 200" className="w-full h-full overflow-visible">
            <defs>
              <radialGradient id="sunGlow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor={moonPhase < 0.5 ? "#fbbf24" : "#10b981"} stopOpacity="0.45" />
                <stop offset="100%" stopColor={moonPhase < 0.5 ? "#f59e0b" : "#065f46"} stopOpacity="0" />
              </radialGradient>
              <mask id="crescentMask">
                <rect width="200" height="200" fill="white" />
                <circle cx={shadowCx} cy={shadowCy} r="34" fill="black" />
              </mask>
            </defs>

            {/* Ambient radial halo */}
            <circle cx="100" cy="100" r="92" fill="url(#sunGlow)" />

            {/* Solar rays (fade out as the sun transitions to moon) */}
            <g style={{ opacity: sunRaysOpacity }} stroke="#fbbf24" strokeWidth="2" strokeLinecap="round">
              {Array.from({ length: 12 }).map((_, i) => {
                const angle = (i * 30 * Math.PI) / 180;
                const x1 = 100 + Math.cos(angle) * 56;
                const y1 = 100 + Math.sin(angle) * 56;
                const x2 = 100 + Math.cos(angle) * 72;
                const y2 = 100 + Math.sin(angle) * 72;
                return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} />;
              })}
            </g>

            {/* Sun / Crescent Moon Orb */}
            <circle cx="100" cy="100" r="36" fill={orbColor} mask="url(#crescentMask)" />

            {/* Eye Logo Reveal: Top & bottom emerald eye arcs sweep into frame + golden star blooms in center */}
            <g style={{ opacity: eyePhase }}>
              {/* Upper eyelid arc sweeping down */}
              <g transform={`translate(0, ${topLidOffsetY})`}>
                <path
                  d="M 14 100 Q 100 28 186 100"
                  fill="none"
                  stroke="#039D6D"
                  strokeWidth="6"
                  strokeLinecap="round"
                />
                <path
                  d="M 42 96 Q 68 58 92 52"
                  fill="none"
                  stroke="#FFCC64"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  opacity="0.7"
                />
                <path
                  d="M 158 96 Q 132 58 108 52"
                  fill="none"
                  stroke="#FFCC64"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  opacity="0.7"
                />
              </g>

              {/* Lower eyelid arc sweeping up */}
              <g transform={`translate(0, ${bottomLidOffsetY})`}>
                <path
                  d="M 14 100 Q 100 172 186 100"
                  fill="none"
                  stroke="#039D6D"
                  strokeWidth="6"
                  strokeLinecap="round"
                />
                <path
                  d="M 42 104 Q 68 142 92 148"
                  fill="none"
                  stroke="#FFCC64"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  opacity="0.7"
                />
                <path
                  d="M 158 104 Q 132 142 108 148"
                  fill="none"
                  stroke="#FFCC64"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  opacity="0.7"
                />
              </g>

              {/* Center four-point golden star blooming inside the crescent */}
              <g transform={`translate(100, 92) scale(${centerStarScale})`}>
                <path
                  d="M 0 -18 C 2 -5 5 -2 18 0 C 5 2 2 5 0 18 C -2 5 -5 2 -18 0 C -5 -2 -2 -5 0 -18 Z"
                  fill="#FFCC64"
                />
              </g>
            </g>
          </svg>
        </div>
      </div>

      {/* Narrative Scroll Sections */}
      <main className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6">
        {/* ACT 1: THE SOLAR WORLD (GREGORIAN) */}
        <section className="min-h-screen flex flex-col justify-center pt-20 pb-16">
          <div className="max-w-2xl space-y-6">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest px-3 py-1 rounded-full bg-amber-500/20 text-amber-200 border border-amber-400/30">
              <span>Chapter 1 · The Solar Default</span>
            </div>
            <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-white leading-[1.08]">
              Modern software runs on the{" "}
              <span className="text-amber-300">Sun.</span>
            </h1>
            <p className="text-lg sm:text-xl text-slate-200/90 leading-relaxed">
              Every invoice, payroll run, subscription, and database timestamp on the internet is anchored to the{" "}
              <strong className="text-white">Gregorian solar calendar</strong>—predictable, fixed, and identical everywhere.
            </p>
            <p className="text-base text-slate-300 leading-relaxed">
              Scroll down to see what happens when Islamic dates meet real-world software.
            </p>
            <div className="pt-4 inline-flex items-center gap-2 text-xs font-medium text-amber-200/80 animate-bounce">
              <ChevronDown className="w-4 h-4" /> Scroll to follow the sun into nightfall
            </div>
          </div>
        </section>

        {/* ACT 2: TRANSITION TO THE LUNAR HIJRI CALENDAR */}
        <section className="min-h-screen flex flex-col justify-center py-20">
          <div className="max-w-2xl space-y-6 bg-slate-950/55 backdrop-blur-md border border-white/10 rounded-2xl p-8 sm:p-10 shadow-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
              <span>Chapter 2 · The Sunnah of the Crescent</span>
            </div>
            <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white leading-tight">
              Islam measures time by the{" "}
              <span className="text-emerald-300">sighted Moon.</span>
            </h2>
            <p className="text-base sm:text-lg text-slate-200 leading-relaxed">
              In the <strong className="text-white">Hijri calendar</strong>, a month is never fixed on a spreadsheet in advance. On the{" "}
              <strong className="text-amber-200">29th evening</strong> of every lunar month, communities look to the western horizon after sunset.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div className="rounded-xl bg-white/5 border border-white/10 p-4">
                <div className="text-sm font-bold text-emerald-300">Crescent Sighted</div>
                <p className="text-xs text-slate-300 mt-1">
                  The current month ends at <strong>29 days</strong>, and the new Hijri month begins at Maghrib.
                </p>
              </div>
              <div className="rounded-xl bg-white/5 border border-white/10 p-4">
                <div className="text-sm font-bold text-amber-300">Not Sighted</div>
                <p className="text-xs text-slate-300 mt-1">
                  The current month completes <strong>30 days</strong>, and the new month begins the following evening.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ACT 3: THE PROBLEM WITH CALCULATED APIS */}
        <section className="min-h-screen flex flex-col justify-center py-20">
          <div className="space-y-8 bg-slate-950/65 backdrop-blur-md border border-white/10 rounded-2xl p-8 sm:p-10 shadow-2xl">
            <div className="max-w-2xl space-y-4">
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest px-3 py-1 rounded-full bg-rose-500/20 text-rose-300 border border-rose-400/30">
                <span>Chapter 3 · Why Existing Hijri APIs Break</span>
              </div>
              <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
                Calculated tables force millions to manually tap{" "}
                <span className="text-amber-300">+1 / -1 day</span> every month.
              </h2>
              <p className="text-base text-slate-300 leading-relaxed">
                Almost every calendar API and mobile app defaults to a calculated Saudi table (Umm al-Qura). When local committees in North America, the UK, Pakistan, Palestine, or Indonesia sight the crescent a day later—or two days later—those apps are silently wrong.
              </p>
            </div>

            {/* Real Divergence Snapshot */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                { region: "Chicago & Palestine", date: "27 Jumada al-Thani", badge: "0d vs. Umm al-Qura", tone: "emerald" },
                { region: "Pakistan & Indonesia", date: "26 Jumada al-Thani", badge: "-1 day divergence", tone: "amber" },
                { region: "UK (New Crescent)", date: "25 Jumada al-Thani", badge: "-2 day divergence", tone: "rose" },
              ].map((card) => (
                <div
                  key={card.region}
                  className="rounded-xl bg-slate-900/80 border border-white/10 p-4 space-y-1.5"
                >
                  <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                    {card.region}
                  </div>
                  <div className="text-lg font-bold text-white">{card.date}</div>
                  <div
                    className={`inline-block text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                      card.tone === "emerald"
                        ? "bg-emerald-500/20 text-emerald-300"
                        : card.tone === "amber"
                        ? "bg-amber-500/20 text-amber-300"
                        : "bg-rose-500/20 text-rose-300"
                    }`}
                  >
                    {card.badge}
                  </div>
                </div>
              ))}
            </div>
            <p className="text-xs text-slate-400">
              Real verified dates captured by TrueHijri adapters for the exact same Gregorian date (Dec 7, 2026).
            </p>
          </div>
        </section>

        {/* ACT 4: INTRODUCING TRUEHIJRI */}
        <section className="min-h-screen flex flex-col justify-center py-20">
          <div className="space-y-8 bg-slate-950/70 backdrop-blur-md border border-emerald-400/25 rounded-2xl p-8 sm:p-10 shadow-2xl">
            <div className="flex items-center gap-4">
              <img
                src="/truehijri-logo.svg"
                alt="TrueHijri optical crescent emblem"
                className="w-16 h-16 rounded-2xl shadow-lg ring-1 ring-emerald-400/40 shrink-0"
              />
              <div>
                <div className="text-xs font-semibold uppercase tracking-widest text-emerald-300">
                  Chapter 4 · Meet TrueHijri
                </div>
                <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white mt-0.5">
                  Verified Sunnah moonsighting, as a single API.
                </h2>
              </div>
            </div>

            <p className="text-base sm:text-lg text-slate-200 leading-relaxed">
              Other services approximate the Hijri calendar with math.{" "}
              <strong className="text-white">TrueHijri</strong> ingests official announcements directly from regional moonsighting committees—so apps, masjid widgets, and Muslim businesses get the{" "}
              <strong className="text-emerald-300">true Hijri date</strong> automatically.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[
                {
                  icon: Globe,
                  title: "9 Official Regional Sources",
                  desc: "Chicago Hilal, Toronto Hilal, UK (New Crescent & Wifaqul Ulama), Palestine Dar al-Ifta, Pakistan MORA Ruet-e-Hilal, Indonesia Kemenag/MABIMS, Moonsighting Australia, plus Umm al-Qura reference.",
                },
                {
                  icon: ShieldCheck,
                  title: "Zero Silent Fallbacks",
                  desc: "If a committee hasn't announced by the 29th night, TrueHijri explicitly returns pending_announcement with fallbackUsed: false instead of silently substituting Saudi dates.",
                },
                {
                  icon: Database,
                  title: "Multi-Year Verified Archive",
                  desc: "PostgreSQL stores every verified 29- and 30-day lunar month with its official announcement URL—powering retroactive Gregorian ↔ Hijri conversion for invoices, payroll, and zakat.",
                },
                {
                  icon: Compass,
                  title: "Audit-Logged Manual Overrides",
                  desc: "If an upstream committee site changes layout on the 29th night, authorized operators can post a verified override with an evidence link and immutable audit trail.",
                },
              ].map((feat) => {
                const Icon = feat.icon;
                return (
                  <div
                    key={feat.title}
                    className="rounded-xl bg-white/5 border border-white/10 p-5 space-y-2"
                  >
                    <Icon className="w-5 h-5 text-emerald-400" />
                    <h3 className="font-bold text-white text-base">{feat.title}</h3>
                    <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">{feat.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ACT 5: FREE TIER VS PREMIUM TIER */}
        <section className="min-h-screen flex flex-col justify-center py-20">
          <div className="space-y-8">
            <div className="text-center max-w-2xl mx-auto space-y-3">
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                <span>Chapter 5 · Two Tiers, Built to Scale</span>
              </div>
              <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
                Open for the Ummah. Ready for business.
              </h2>
              <p className="text-sm sm:text-base text-slate-300">
                Start free with our MIT open-source engine—or upgrade to Premium for global committee coverage, historical ledgers, and metered scale.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Free Tier */}
              <div className="rounded-2xl bg-slate-950/75 backdrop-blur-md border border-emerald-500/30 p-7 flex flex-col justify-between space-y-6">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300">
                      Free Tier · Open Source (MIT)
                    </span>
                    <span className="text-2xl font-extrabold text-white">$0</span>
                  </div>
                  <p className="text-sm text-slate-300">
                    Self-hostable, zero-database live engine for masajid, community sites, and indie developers.
                  </p>
                  <ul className="space-y-2.5 text-sm text-slate-200">
                    {[
                      "2 flagship sources (chicago-hilal & umm-al-qura)",
                      "Live current Hijri date & 29th/30th night status",
                      "No API key required (/api/oss/v1/*)",
                      "Explicit fallbackUsed: false integrity guarantee",
                      "MIT open-source repository on GitHub",
                    ].map((item) => (
                      <li key={item} className="flex items-start gap-2.5">
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <button
                  onClick={() => onLaunchApp("docs")}
                  className="w-full py-2.5 px-4 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/40 text-emerald-200 font-semibold text-sm transition cursor-pointer"
                >
                  View Free Tier Quickstart
                </button>
              </div>

              {/* Premium Tier */}
              <div className="rounded-2xl bg-slate-950/85 backdrop-blur-md border border-amber-400/40 p-7 flex flex-col justify-between space-y-6 shadow-xl shadow-amber-500/5">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-amber-500/20 text-amber-300">
                      Premium Tier · Cloud API
                    </span>
                    <span className="text-sm font-bold text-amber-200">$0.50 / 1k queries</span>
                  </div>
                  <p className="text-sm text-slate-300">
                    Full PostgreSQL sighting archive and metered developer platform for apps, fintech, and global Islamic organizations.
                  </p>
                  <ul className="space-y-2.5 text-sm text-slate-200">
                    {[
                      "All 9 regional committees (US, Canada, UK, Palestine, Pakistan, Indonesia, Australia, Saudi)",
                      "Multi-committee live comparison & divergence tracking",
                      "2–3 years of verified PostgreSQL sighting history",
                      "Batch Gregorian ↔ Hijri business ledger conversion (up to 500 records/call)",
                      "Embeddable zero-offset widget + 6-language SDK docs (TS, Python, Java, Go, C#, cURL)",
                      "API key management, usage metering & audit-logged admin overrides",
                    ].map((item) => (
                      <li key={item} className="flex items-start gap-2.5">
                        <Sparkles className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <button
                  onClick={() => onLaunchApp("explorer")}
                  className="w-full py-2.5 px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm transition cursor-pointer"
                >
                  Explore All 9 Committees Live
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* ACT 6: FINAL CTA */}
        <section className="py-24 text-center space-y-6">
          <div className="bg-slate-950/75 backdrop-blur-md border border-white/10 rounded-2xl p-8 sm:p-12 space-y-6">
            <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
              Ready to see TrueHijri in action?
            </h2>
            <p className="text-sm sm:text-base text-slate-300 max-w-xl mx-auto">
              Compare all 9 live moonsighting committees side by side, test the embeddable widget, backfill a business ledger, or run live API requests in 6 languages.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                onClick={() => onLaunchApp("explorer")}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm transition cursor-pointer"
              >
                Launch Interactive Demo <ArrowRight className="w-4 h-4" />
              </button>
              <button
                onClick={() => onLaunchApp("docs")}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white font-semibold text-sm transition cursor-pointer"
              >
                <Code2 className="w-4 h-4 text-emerald-300" /> Open API Docs &amp; SDKs
              </button>
              <a
                href="https://github.com/Aeronaut101/truehijri-core"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-white/10 text-slate-200 font-medium text-sm transition"
              >
                <BookOpen className="w-4 h-4 text-amber-300" /> GitHub (MIT Core)
              </a>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
