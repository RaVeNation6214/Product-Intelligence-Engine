"use client";
import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { auth } from "@/lib/api";
import { setToken, getToken } from "@/lib/utils";
import {
  Brain, Zap, BarChart3, FileText, ArrowLeft,
  Eye, EyeOff, Loader2, Sparkles
} from "lucide-react";

const bullets = [
  { icon: Brain, label: "AI-powered feedback clustering", color: "text-blue-400", bg: "bg-blue-500/10 border-blue-500/20" },
  { icon: BarChart3, label: "RICE/ICE feature scoring", color: "text-green-400", bg: "bg-green-500/10 border-green-500/20" },
  { icon: FileText, label: "Auto-generated PRDs", color: "text-purple-400", bg: "bg-purple-500/10 border-purple-500/20" },
  { icon: Zap, label: "Jira-ready ticket breakdown", color: "text-yellow-400", bg: "bg-yellow-500/10 border-yellow-500/20" },
];

// ── Inner component needs Suspense because of useSearchParams ──
function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [mode, setMode] = useState<"login" | "register">(
    params.get("mode") === "register" ? "register" : "login"
  );
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (getToken()) router.push("/dashboard");
  }, [router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res =
        mode === "login"
          ? await auth.login(form.email, form.password)
          : await auth.register(form.name, form.email, form.password);
      setToken(res.access_token);
      router.push("/dashboard");
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { detail?: string } } };
      const msg = axiosErr?.response?.data?.detail;
      setError(msg || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const switchMode = (m: "login" | "register") => {
    setMode(m);
    setError("");
    setForm({ name: "", email: "", password: "" });
  };

  return (
    <div className="min-h-screen bg-background flex">
      {/* ── Left: Branding ─────────────────────────── */}
      <div
        className="hidden lg:flex flex-col justify-between w-[480px] shrink-0 p-10 relative overflow-hidden"
        style={{
          background: "linear-gradient(135deg, hsl(230,20%,6%) 0%, hsl(230,20%,4%) 100%)",
          borderRight: "1px solid rgba(255,255,255,0.06)",
        }}
      >
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-0 left-0 w-80 h-80 bg-blue-600/10 rounded-full blur-3xl -translate-x-1/2 -translate-y-1/2" />
          <div className="absolute bottom-0 right-0 w-80 h-80 bg-purple-600/10 rounded-full blur-3xl translate-x-1/2 translate-y-1/2" />
        </div>

        <Link href="/" className="flex items-center gap-3 relative z-10">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 to-blue-400 flex items-center justify-center shadow-lg shadow-blue-500/30">
            <Brain className="w-6 h-6 text-white" />
          </div>
          <div>
            <div className="font-black text-lg gradient-text-blue">PIE</div>
            <div className="text-xs text-white/40">Product Intelligence Engine</div>
          </div>
        </Link>

        <div className="relative z-10 space-y-8">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs font-medium">
              <Sparkles className="w-3.5 h-3.5" />
              AI-native product discovery
            </div>
            <h1 className="text-4xl font-black leading-tight text-white">
              From raw feedback<br />
              to <span className="gradient-text">structured roadmaps</span>
            </h1>
            <p className="text-white/50 leading-relaxed">
              Upload any feedback format. PIE clusters, scores, and turns insights into PRDs and engineering tickets automatically.
            </p>
          </div>
          <div className="space-y-3">
            {bullets.map(({ icon: Icon, label, color, bg }) => (
              <div key={label} className={`flex items-center gap-3 px-4 py-3 rounded-xl border ${bg}`}
                style={{ background: "rgba(255,255,255,0.03)" }}>
                <Icon className={`w-4 h-4 ${color} shrink-0`} />
                <span className="text-sm text-white/60">{label}</span>
              </div>
            ))}
          </div>
        </div>

        <p className="text-xs text-white/30 relative z-10">
          Powered by Google Gemini 1.5 · SentenceTransformers · HDBSCAN
        </p>
      </div>

      {/* ── Right: Form ────────────────────────────── */}
      <div className="flex-1 flex flex-col items-center justify-center p-8">
        <div className="w-full max-w-md space-y-7">

          <Link href="/" className="inline-flex items-center gap-2 text-sm text-white/40 hover:text-white transition group">
            <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
            Back to home
          </Link>

          <div className="flex items-center gap-2 lg:hidden">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-600 to-blue-400 flex items-center justify-center">
              <Brain className="w-5 h-5 text-white" />
            </div>
            <span className="font-black gradient-text-blue">PIE</span>
          </div>

          <div className="space-y-1">
            <h2 className="text-3xl font-black">
              {mode === "login" ? "Welcome back" : "Create account"}
            </h2>
            <p className="text-muted-foreground">
              {mode === "login"
                ? "Sign in to your workspace"
                : "Set up your product intelligence workspace"}
            </p>
          </div>

          {/* Mode toggle */}
          <div className="flex rounded-xl p-1 gap-1" style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }}>
            {(["login", "register"] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => switchMode(m)}
                className={`flex-1 py-2.5 rounded-lg text-sm font-bold transition-all duration-200 ${
                  mode === m
                    ? "bg-white/10 text-white"
                    : "text-white/40 hover:text-white"
                }`}
              >
                {m === "login" ? "Sign In" : "Sign Up"}
              </button>
            ))}
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === "register" && (
              <div className="space-y-1.5">
                <label className="block text-sm font-semibold text-muted-foreground">Full Name</label>
                <input
                  type="text"
                  required
                  autoComplete="name"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Jane Smith"
                  className="input-field"
                />
              </div>
            )}

            <div className="space-y-1.5">
              <label className="block text-sm font-semibold text-muted-foreground">Email</label>
              <input
                type="email"
                required
                autoComplete="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="you@company.com"
                className="input-field"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-sm font-semibold text-muted-foreground">Password</label>
              <div className="relative">
                <input
                  type={showPw ? "text" : "password"}
                  required
                  autoComplete={mode === "login" ? "current-password" : "new-password"}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="••••••••"
                  className="input-field pr-12"
                />
                <button
                  type="button"
                  onClick={() => setShowPw(!showPw)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition p-1"
                >
                  {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {error && (
              <div className="px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/25 text-red-400 text-sm">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full py-3.5 text-base"
            >
              {loading ? (
                <><Loader2 className="w-4 h-4 animate-spin" /> Please wait...</>
              ) : mode === "login" ? (
                "Sign In"
              ) : (
                "Create Account"
              )}
            </button>
          </form>

          <p className="text-center text-sm text-muted-foreground">
            {mode === "login" ? "New here?" : "Already have an account?"}{" "}
            <button
              type="button"
              onClick={() => switchMode(mode === "login" ? "register" : "login")}
              className="text-blue-400 hover:text-blue-300 font-semibold transition"
            >
              {mode === "login" ? "Create an account" : "Sign in instead"}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}

// ── Page wrapper — Suspense required by Next.js 14 for useSearchParams ──
export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-background flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-blue-400" />
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
