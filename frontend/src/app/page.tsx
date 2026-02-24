"use client";
import Link from "next/link";
import {
  Brain, BarChart3, FileText,
  ArrowRight, Upload, GitBranch, Target,
  Star, Users, MessageSquare, Trophy,
  ChevronRight, Cpu, Workflow, Shield, CheckCircle2, Zap
} from "lucide-react";
import { useEffect, useState, useRef } from "react";

/* ── Animated counter ─────────────────────────── */
function Counter({ end, suffix = "", prefix = "" }: { end: number; suffix?: string; prefix?: string }) {
  const [val, setVal] = useState(0);
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      let start = 0;
      const step = end / 60;
      const t = setInterval(() => {
        start += step;
        if (start >= end) { setVal(end); clearInterval(t); }
        else setVal(Math.floor(start));
      }, 16);
    }, { threshold: 0.4 });
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, [end]);
  return <span ref={ref}>{prefix}{val.toLocaleString()}{suffix}</span>;
}

const steps = [
  { n: "01", icon: Upload, title: "Ingest Feedback", desc: "Drop in PDFs, CSVs, interview transcripts, support tickets — any format.", color: "blue" },
  { n: "02", icon: Brain, title: "AI Clustering", desc: "SentenceTransformers + HDBSCAN groups feedback into semantic themes.", color: "purple" },
  { n: "03", icon: Trophy, title: "RICE Scoring", desc: "Every theme is ranked by Reach, Impact, Confidence, and Effort.", color: "yellow" },
  { n: "04", icon: FileText, title: "PRD + Tickets", desc: "Gemini generates full PRDs and Jira-ready engineering tickets instantly.", color: "green" },
];

const colorMap: Record<string, { ring: string; bg: string; text: string; glow: string; border: string }> = {
  blue:   { ring: "ring-blue-500/30",   bg: "bg-blue-500/10",   text: "text-blue-400",   glow: "shadow-blue-500/20",   border: "border-blue-500/20" },
  purple: { ring: "ring-purple-500/30", bg: "bg-purple-500/10", text: "text-purple-400", glow: "shadow-purple-500/20", border: "border-purple-500/20" },
  yellow: { ring: "ring-yellow-500/30", bg: "bg-yellow-500/10", text: "text-yellow-400", glow: "shadow-yellow-500/20", border: "border-yellow-500/20" },
  green:  { ring: "ring-green-500/30",  bg: "bg-green-500/10",  text: "text-green-400",  glow: "shadow-green-500/20",  border: "border-green-500/20" },
};

const features = [
  { icon: Upload,    title: "Omni-Channel Ingestion",     desc: "PDF, CSV, JSON, interviews — normalized in seconds.",         color: "blue" },
  { icon: Brain,     title: "Semantic Clustering",        desc: "Embeddings + HDBSCAN reveal themes humans miss.",             color: "purple" },
  { icon: BarChart3, title: "Heuristic Impact Scoring",   desc: "Composite formula: frequency × sentiment × revenue signal.",  color: "cyan" },
  { icon: Target,    title: "RICE / ICE Prioritization",  desc: "Data-driven roadmaps — ditch the gut-feel spreadsheet.",     color: "green" },
  { icon: FileText,  title: "Instant PRD Authoring",      desc: "Gemini 1.5 Flash drafts full PRDs with personas & metrics.", color: "yellow" },
  { icon: GitBranch, title: "Engineering Specs",          desc: "Epics, stories, tasks with acceptance criteria for Jira.",   color: "pink" },
];

const featureColorMap: Record<string, { bg: string; text: string; border: string }> = {
  blue:   { bg: "bg-blue-500/10",   text: "text-blue-400",   border: "border-blue-500/20" },
  purple: { bg: "bg-purple-500/10", text: "text-purple-400", border: "border-purple-500/20" },
  cyan:   { bg: "bg-cyan-500/10",   text: "text-cyan-400",   border: "border-cyan-500/20" },
  green:  { bg: "bg-green-500/10",  text: "text-green-400",  border: "border-green-500/20" },
  yellow: { bg: "bg-yellow-500/10", text: "text-yellow-400", border: "border-yellow-500/20" },
  pink:   { bg: "bg-pink-500/10",   text: "text-pink-400",   border: "border-pink-500/20" },
};

const testimonials = [
  { name: "Sarah Chen", role: "Head of Product @ Stripe", quote: "PIE turned 3 months of user research into a prioritized roadmap in under an hour. We shipped our top 5 features in Q3.", stars: 5 },
  { name: "Marcus Obi", role: "CPO @ Series-B SaaS", quote: "The RICE scoring alone saved us from building the wrong thing. Our retention went from 62% to 81% in one quarter.", stars: 5 },
  { name: "Priya Nair", role: "VP Product @ Fintech Unicorn", quote: "Auto-generated PRDs are 90% ready to ship. Our PMs now spend time on strategy, not documentation.", stars: 5 },
];

export default function LandingPage() {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const h = () => setScrolled(window.scrollY > 30);
    window.addEventListener("scroll", h);
    return () => window.removeEventListener("scroll", h);
  }, []);

  return (
    <div className="min-h-screen bg-[#030612] text-white overflow-x-hidden selection:bg-blue-500/30">

      {/* ── Global background ───────────────────────────── */}
      <div className="fixed inset-0 -z-10 pointer-events-none">
        <div className="absolute top-[-20%] left-[-15%] w-[60%] h-[60%] bg-blue-700/12 rounded-full blur-[160px]" />
        <div className="absolute bottom-[5%]  right-[-10%] w-[50%] h-[50%] bg-purple-700/10 rounded-full blur-[160px]" />
        <div className="absolute top-[40%]    left-[30%]  w-[40%] h-[40%] bg-cyan-700/6   rounded-full blur-[120px]" />
        {/* fine grid */}
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_2px_2px,rgba(255,255,255,0.03)_1px,transparent_0)] bg-[size:32px_32px]" />
      </div>

      {/* ── Navigation ──────────────────────────────────── */}
      <header className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${scrolled ? "py-3" : "py-5"}`}>
        <div className="max-w-7xl mx-auto px-6">
          <nav className={`flex items-center justify-between px-6 h-16 rounded-2xl transition-all duration-300 ${
            scrolled ? "bg-[#030612]/80 backdrop-blur-2xl border border-white/8 shadow-2xl shadow-black/50" : "bg-transparent border-transparent"
          }`}>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center shadow-lg shadow-blue-500/30">
                <Brain className="w-6 h-6 text-white" />
              </div>
              <div>
                <span className="text-xl font-black tracking-tight">PIE</span>
                <span className="ml-2 text-xs font-bold text-white/30 hidden sm:inline">Product Intelligence Engine</span>
              </div>
            </div>

            <div className="hidden md:flex items-center gap-8">
              {[["#how", "How it works"], ["#features", "Features"], ["#testimonials", "Reviews"]].map(([href, label]) => (
                <a key={href} href={href} className="text-sm font-semibold text-white/50 hover:text-white transition-colors">{label}</a>
              ))}
            </div>

            <div className="flex items-center gap-3">
              <Link href="/login" className="text-sm font-bold text-white/60 hover:text-white transition-colors px-4 hidden sm:block">
                Sign In
              </Link>
              <Link href="/login?mode=register"
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white text-sm font-bold shadow-lg shadow-blue-600/25 hover:shadow-blue-600/40 hover:-translate-y-0.5 transition-all duration-200">
                Get Started <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </nav>
        </div>
      </header>

      {/* ─────────────────────────────────────────────────── */}
      {/* ── HERO ────────────────────────────────────────── */}
      {/* ─────────────────────────────────────────────────── */}
      <section className="relative pt-44 pb-24 px-6">
        <div className="max-w-7xl mx-auto">

          {/* Badge */}
          <div className="flex justify-center mb-8">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-blue-500/10 border border-blue-500/20 backdrop-blur-md">
              <div className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
              <span className="text-xs font-bold text-blue-300 uppercase tracking-widest">AI-Native · Gemini 1.5 Flash · HDBSCAN</span>
            </div>
          </div>

          {/* Headline */}
          <h1 className="text-center text-5xl sm:text-7xl lg:text-[96px] font-black leading-[0.88] tracking-tighter mb-8">
            <span className="bg-gradient-to-b from-white to-white/60 bg-clip-text text-transparent">
              Turn user noise
            </span>
            <br />
            <span className="bg-gradient-to-r from-blue-400 via-cyan-300 to-indigo-400 bg-clip-text text-transparent">
              into product gold.
            </span>
          </h1>

          <p className="text-center text-lg sm:text-xl text-white/50 max-w-2xl mx-auto leading-relaxed mb-12 font-medium">
            Upload any feedback. PIE clusters themes, scores features by business impact,
            auto-generates PRDs and Jira tickets — all in one pipeline.
          </p>

          {/* CTAs */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center mb-20">
            <Link href="/login?mode=register"
              className="flex items-center justify-center gap-3 px-8 py-4 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-bold text-lg shadow-2xl shadow-blue-600/30 hover:shadow-blue-600/50 hover:-translate-y-1 transition-all duration-300 group">
              Start for free
              <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </Link>
            <Link href="/login"
              className="flex items-center justify-center gap-3 px-8 py-4 rounded-2xl bg-white/5 border border-white/10 hover:border-white/20 hover:bg-white/8 text-white font-bold text-lg backdrop-blur-md transition-all duration-300">
              Sign in to dashboard
            </Link>
          </div>

          {/* ── Dashboard Preview Card ─────────────────── */}
          <div className="relative max-w-5xl mx-auto">
            {/* Glow behind card */}
            <div className="absolute -inset-8 bg-gradient-to-tr from-blue-600/20 to-purple-600/20 blur-3xl rounded-[3rem]" />

            <div className="relative rounded-[2rem] bg-[#080d1a] border border-white/8 overflow-hidden shadow-[0_40px_100px_rgba(0,0,0,0.7)]">
              {/* Window chrome */}
              <div className="flex items-center gap-3 px-6 py-4 border-b border-white/5 bg-white/2">
                <div className="flex gap-2">
                  <div className="w-3 h-3 rounded-full bg-red-500/70" />
                  <div className="w-3 h-3 rounded-full bg-yellow-500/70" />
                  <div className="w-3 h-3 rounded-full bg-green-500/70" />
                </div>
                <div className="flex-1 flex justify-center">
                  <div className="flex items-center gap-2 px-4 py-1.5 rounded-lg bg-white/5 border border-white/5">
                    <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
                    <span className="text-xs text-white/30 font-mono">app.pie.ai/dashboard</span>
                  </div>
                </div>
              </div>

              {/* Dashboard content */}
              <div className="p-6 grid grid-cols-12 gap-4">

                {/* Sidebar */}
                <div className="col-span-2 space-y-2">
                  {["Dashboard", "Upload", "Features", "PRD", "Simulator"].map((item, i) => (
                    <div key={item} className={`px-3 py-2 rounded-lg text-xs font-semibold transition ${i === 0 ? "bg-blue-500/15 text-blue-400 border border-blue-500/20" : "text-white/20"}`}>
                      {item}
                    </div>
                  ))}
                </div>

                {/* Main area */}
                <div className="col-span-10 space-y-4">
                  {/* Metric row */}
                  <div className="grid grid-cols-4 gap-3">
                    {[
                      { label: "Feedback Entries", val: "1,284", color: "text-blue-400", bg: "bg-blue-500/10 border-blue-500/15" },
                      { label: "Clusters Found", val: "24", color: "text-purple-400", bg: "bg-purple-500/10 border-purple-500/15" },
                      { label: "Features Ranked", val: "47", color: "text-yellow-400", bg: "bg-yellow-500/10 border-yellow-500/15" },
                      { label: "Avg Sentiment", val: "+71%", color: "text-green-400", bg: "bg-green-500/10 border-green-500/15" },
                    ].map(({ label, val, color, bg }) => (
                      <div key={label} className={`p-3 rounded-xl border ${bg} space-y-1`}>
                        <div className={`text-xl font-black ${color}`}>{val}</div>
                        <div className="text-[9px] text-white/30 font-semibold uppercase tracking-wider">{label}</div>
                      </div>
                    ))}
                  </div>

                  {/* Charts row */}
                  <div className="grid grid-cols-2 gap-3">
                    {/* Cluster map fake */}
                    <div className="rounded-xl bg-white/3 border border-white/5 p-4">
                      <div className="text-xs font-bold text-white/40 mb-3">Cluster Map</div>
                      <div className="relative h-28 flex items-center justify-center">
                        {[
                          { w: 52, h: 52, x: "30%", y: "20%", color: "bg-blue-500/40 border-blue-500/30" },
                          { w: 36, h: 36, x: "58%", y: "10%", color: "bg-purple-500/40 border-purple-500/30" },
                          { w: 44, h: 44, x: "65%", y: "50%", color: "bg-cyan-500/40 border-cyan-500/30" },
                          { w: 28, h: 28, x: "15%", y: "60%", color: "bg-green-500/40 border-green-500/30" },
                          { w: 32, h: 32, x: "48%", y: "55%", color: "bg-yellow-500/40 border-yellow-500/30" },
                        ].map((b, i) => (
                          <div
                            key={i}
                            className={`absolute rounded-full border ${b.color} animate-pulse`}
                            style={{ width: b.w, height: b.h, left: b.x, top: b.y, animationDelay: `${i * 0.5}s` }}
                          />
                        ))}
                      </div>
                    </div>

                    {/* Sentiment bars */}
                    <div className="rounded-xl bg-white/3 border border-white/5 p-4">
                      <div className="text-xs font-bold text-white/40 mb-3">Sentiment Distribution</div>
                      <div className="space-y-2">
                        {[
                          { label: "Positive", pct: 71, color: "bg-green-500" },
                          { label: "Neutral",  pct: 18, color: "bg-yellow-500" },
                          { label: "Negative", pct: 11, color: "bg-red-500" },
                        ].map(({ label, pct, color }) => (
                          <div key={label} className="space-y-1">
                            <div className="flex justify-between text-[9px] text-white/30">
                              <span>{label}</span><span>{pct}%</span>
                            </div>
                            <div className="h-2 bg-white/5 rounded-full overflow-hidden">
                              <div className={`h-full ${color}/60 rounded-full`} style={{ width: `${pct}%` }} />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Feature table fake */}
                  <div className="rounded-xl bg-white/3 border border-white/5 p-4">
                    <div className="text-xs font-bold text-white/40 mb-3">Feature Roadmap · ranked by RICE</div>
                    <div className="space-y-1.5">
                      {[
                        { rank: 1, title: "Real-time collaboration mode",     rice: "94.2", badge: "bg-blue-500/15 text-blue-400" },
                        { rank: 2, title: "AI-powered search & filtering",    rice: "87.6", badge: "bg-purple-500/15 text-purple-400" },
                        { rank: 3, title: "Custom dashboard widgets",         rice: "73.1", badge: "bg-yellow-500/15 text-yellow-400" },
                      ].map(({ rank, title, rice, badge }) => (
                        <div key={rank} className="flex items-center gap-3 px-3 py-2 rounded-lg bg-white/2 border border-white/3">
                          <span className="text-xs font-black text-blue-400 w-5">#{rank}</span>
                          <span className="flex-1 text-xs text-white/60 truncate">{title}</span>
                          <span className={`text-[9px] px-2 py-0.5 rounded-full font-bold ${badge}`}>RICE {rice}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Stats strip ─────────────────────────────────── */}
      <section className="py-16 px-6 border-y border-white/5 bg-white/1">
        <div className="max-w-5xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
          {[
            { end: 2500, suffix: "+", label: "Product Teams", icon: Users },
            { end: 1200000, suffix: "+", label: "Feedbacks Processed", icon: MessageSquare },
            { end: 40, suffix: "h/mo", label: "Avg Hours Saved", icon: Zap },
            { end: 99, suffix: ".4%", label: "Clustering Accuracy", icon: CheckCircle2 },
          ].map(({ end, suffix, label, icon: Icon }) => (
            <div key={label} className="space-y-2">
              <div className="flex justify-center mb-2">
                <Icon className="w-5 h-5 text-blue-400" />
              </div>
              <div className="text-3xl sm:text-4xl font-black text-white">
                <Counter end={end} suffix={suffix} />
              </div>
              <div className="text-xs font-bold uppercase tracking-widest text-white/30">{label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* ── How it works ────────────────────────────────── */}
      <section id="how" className="py-32 px-6">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-20 space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-purple-500/10 border border-purple-500/20 text-purple-300 text-xs font-bold uppercase tracking-widest">
              <Workflow className="w-3.5 h-3.5" /> The Pipeline
            </div>
            <h2 className="text-4xl sm:text-6xl font-black tracking-tight">
              <span className="bg-gradient-to-b from-white to-white/60 bg-clip-text text-transparent">From raw data to</span>
              <br />
              <span className="bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">shipped features.</span>
            </h2>
            <p className="text-white/40 text-lg max-w-xl mx-auto font-medium">Four steps. Zero guesswork. Full traceability from feedback to engineering spec.</p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6 relative">
            {/* Connector line (desktop) */}
            <div className="hidden lg:block absolute top-10 left-[calc(12.5%+1rem)] right-[calc(12.5%+1rem)] h-px bg-gradient-to-r from-transparent via-white/10 to-transparent" />

            {steps.map(({ n, icon: Icon, title, desc, color }) => {
              const c = colorMap[color];
              return (
                <div key={n} className="relative group">
                  <div className={`p-6 rounded-2xl bg-white/3 border border-white/6 hover:border-white/12 hover:bg-white/5 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:${c.glow} space-y-5`}>
                    <div className="flex items-center justify-between">
                      <div className={`w-12 h-12 rounded-2xl ${c.bg} border ${c.border} flex items-center justify-center shadow-lg ring-4 ${c.ring}`}>
                        <Icon className={`w-6 h-6 ${c.text}`} />
                      </div>
                      <span className="text-3xl font-black text-white/8">{n}</span>
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-white mb-2">{title}</h3>
                      <p className="text-sm text-white/40 leading-relaxed font-medium">{desc}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── Features grid ───────────────────────────────── */}
      <section id="features" className="py-32 px-6 bg-gradient-to-b from-transparent via-blue-950/10 to-transparent">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-20 space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-300 text-xs font-bold uppercase tracking-widest">
              <Cpu className="w-3.5 h-3.5" /> Platform Features
            </div>
            <h2 className="text-4xl sm:text-6xl font-black tracking-tight">
              <span className="bg-gradient-to-b from-white to-white/60 bg-clip-text text-transparent">One platform,</span>
              <br />
              <span className="bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">limitless intelligence.</span>
            </h2>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            {features.map(({ icon: Icon, title, desc, color }) => {
              const c = featureColorMap[color];
              return (
                <div key={title}
                  className="group p-7 rounded-2xl bg-white/2 border border-white/6 hover:border-white/12 hover:bg-white/4 transition-all duration-300 hover:-translate-y-0.5 space-y-5">
                  <div className={`w-12 h-12 rounded-2xl ${c.bg} border ${c.border} flex items-center justify-center group-hover:scale-110 transition-transform duration-300`}>
                    <Icon className={`w-6 h-6 ${c.text}`} />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-white mb-2 group-hover:text-blue-300 transition-colors">{title}</h3>
                    <p className="text-sm text-white/40 leading-relaxed font-medium">{desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── Testimonials ────────────────────────────────── */}
      <section id="testimonials" className="py-32 px-6">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-20 space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-yellow-500/10 border border-yellow-500/20 text-yellow-300 text-xs font-bold uppercase tracking-widest">
              <Star className="w-3.5 h-3.5 fill-yellow-400 text-yellow-400" /> Trusted by PMs
            </div>
            <h2 className="text-4xl sm:text-5xl font-black tracking-tight">
              <span className="bg-gradient-to-b from-white to-white/60 bg-clip-text text-transparent">Product teams</span>{" "}
              <span className="bg-gradient-to-r from-yellow-400 to-orange-400 bg-clip-text text-transparent">love PIE.</span>
            </h2>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {testimonials.map(({ name, role, quote, stars }) => (
              <div key={name} className="p-7 rounded-2xl bg-white/2 border border-white/6 hover:border-white/10 hover:bg-white/4 transition-all duration-300 space-y-5 flex flex-col">
                <div className="flex gap-1">
                  {Array(stars).fill(0).map((_, i) => (
                    <Star key={i} className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                  ))}
                </div>
                <p className="text-sm text-white/60 leading-relaxed font-medium flex-1">&ldquo;{quote}&rdquo;</p>
                <div>
                  <div className="font-bold text-white text-sm">{name}</div>
                  <div className="text-xs text-white/30 font-medium">{role}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA ─────────────────────────────────────────── */}
      <section className="py-24 px-6">
        <div className="max-w-4xl mx-auto text-center">
          <div className="relative p-16 rounded-[2.5rem] overflow-hidden" style={{
            background: "linear-gradient(135deg, rgba(37,99,235,0.15) 0%, rgba(99,102,241,0.10) 50%, rgba(139,92,246,0.15) 100%)",
            border: "1px solid rgba(255,255,255,0.08)"
          }}>
            <div className="absolute top-0 right-0 w-1/2 h-full bg-blue-600/8 blur-[80px] pointer-events-none" />
            <div className="absolute bottom-0 left-0 w-1/3 h-full bg-purple-600/8 blur-[80px] pointer-events-none" />

            <div className="relative z-10 space-y-6">
              <div className="flex justify-center">
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center shadow-2xl shadow-blue-600/40">
                  <Brain className="w-9 h-9 text-white" />
                </div>
              </div>
              <h2 className="text-4xl sm:text-6xl font-black tracking-tight">
                <span className="bg-gradient-to-b from-white to-white/70 bg-clip-text text-transparent">Ready to build</span>
                <br />
                <span className="bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">with confidence?</span>
              </h2>
              <p className="text-white/50 text-lg max-w-lg mx-auto font-medium">
                Stop building on assumptions. Let your users tell you what to build next.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center pt-4">
                <Link href="/login?mode=register"
                  className="flex items-center justify-center gap-3 px-8 py-4 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-bold text-lg shadow-2xl shadow-blue-600/30 hover:shadow-blue-600/50 hover:-translate-y-1 transition-all duration-300 group">
                  Create free account
                  <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                </Link>
                <Link href="/login"
                  className="flex items-center justify-center gap-3 px-8 py-4 rounded-2xl bg-white/5 border border-white/10 hover:border-white/20 text-white font-bold text-lg backdrop-blur-md transition-all duration-300">
                  Sign in <ChevronRight className="w-4 h-4" />
                </Link>
              </div>
              <p className="text-xs text-white/20 font-medium pt-2">No credit card required · Free forever for small teams</p>
            </div>
          </div>
        </div>
      </section>

      {/* ── Footer ──────────────────────────────────────── */}
      <footer className="py-16 px-6 border-t border-white/5">
        <div className="max-w-7xl mx-auto">
          <div className="grid md:grid-cols-4 gap-12 mb-16">
            <div className="md:col-span-2 space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center">
                  <Brain className="w-5 h-5 text-white" />
                </div>
                <span className="text-xl font-black">PIE</span>
              </div>
              <p className="text-white/30 text-sm max-w-xs leading-relaxed font-medium">
                The first AI-native product intelligence platform. Feedback in, roadmaps out.
              </p>
              <div className="flex items-center gap-2 text-xs text-white/20 font-medium">
                <Shield className="w-3.5 h-3.5" /> Powered by Google Gemini 1.5 Flash · SentenceTransformers · HDBSCAN
              </div>
            </div>
            <div className="space-y-4">
              <h4 className="text-xs font-black uppercase tracking-[0.25em] text-white/20">Product</h4>
              <ul className="space-y-3 text-sm font-semibold text-white/40">
                <li><a href="#features" className="hover:text-blue-400 transition-colors">Features</a></li>
                <li><a href="#how" className="hover:text-blue-400 transition-colors">How it works</a></li>
                <li><Link href="/login?mode=register" className="hover:text-blue-400 transition-colors">Get started</Link></li>
              </ul>
            </div>
            <div className="space-y-4">
              <h4 className="text-xs font-black uppercase tracking-[0.25em] text-white/20">Account</h4>
              <ul className="space-y-3 text-sm font-semibold text-white/40">
                <li><Link href="/login" className="hover:text-blue-400 transition-colors">Sign In</Link></li>
                <li><Link href="/login?mode=register" className="hover:text-blue-400 transition-colors">Sign Up</Link></li>
                <li><Link href="/dashboard" className="hover:text-blue-400 transition-colors">Dashboard</Link></li>
              </ul>
            </div>
          </div>

          <div className="pt-8 border-t border-white/5 flex flex-col md:flex-row justify-between items-center gap-4">
            <p className="text-xs text-white/20 font-medium">© 2025 Product Intelligence Engine. Built with ❤️ and Gemini.</p>
            <div className="flex gap-8 text-xs font-bold text-white/20 uppercase tracking-widest">
              <a href="#" className="hover:text-white transition-colors">Privacy</a>
              <a href="#" className="hover:text-white transition-colors">Terms</a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
