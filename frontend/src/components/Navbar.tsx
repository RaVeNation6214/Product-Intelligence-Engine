"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Brain, LayoutDashboard, Upload, Lightbulb,
  FileText, TrendingUp, LogOut, ChevronRight,
  Settings, User, HelpCircle, Sparkles
} from "lucide-react";
import { removeToken, cn } from "@/lib/utils";

const mainNav = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, desc: "Overview & clusters" },
  { href: "/upload", label: "Upload Center", icon: Upload, desc: "Ingest feedback" },
  { href: "/features", label: "Feature Lab", icon: Lightbulb, desc: "RICE/ICE scoring" },
];

const secondaryNav = [
  { href: "/prd", label: "PRD Editor", icon: FileText, desc: "Generate documents" },
  { href: "/simulator", label: "Simulator", icon: TrendingUp, desc: "Business impact" },
];

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();

  const handleLogout = () => {
    removeToken();
    router.push("/login");
  };

  return (
    <nav className="fixed top-0 left-0 h-full w-72 bg-[#030612]/80 backdrop-blur-2xl border-r border-white/5 flex flex-col z-40 custom-sidebar-scroll overflow-y-auto">
      {/* ── Header ─────────────────────────────── */}
      <div className="p-8 pb-6">
        <Link href="/dashboard" className="flex items-center gap-4 group">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center shadow-2xl shadow-blue-500/20 group-hover:shadow-blue-500/40 group-hover:scale-105 transition-all duration-300">
            <Brain className="w-7 h-7 text-white" />
          </div>
          <div>
            <div className="font-black text-xl tracking-tighter text-white">PIE</div>
            <div className="text-[10px] font-black uppercase tracking-[0.2em] text-white/30">Intelligence</div>
          </div>
        </Link>
      </div>

      <div className="flex-1 px-4 space-y-8">
        {/* ── Main Ops ─────────────────────────── */}
        <div className="space-y-1">
          <div className="px-4 mb-2">
            <span className="text-[10px] font-black uppercase tracking-[0.3em] text-white/20">Discovery</span>
          </div>
          {mainNav.map(({ href, label, icon: Icon, desc }) => {
            const active = pathname === href || pathname.startsWith(href + "/");
            return (
              <Link
                key={href}
                href={href}
                className={cn(
                  "flex items-center gap-3 px-4 py-3.5 rounded-xl text-sm font-bold transition-all duration-300 group relative overflow-hidden",
                  active
                    ? "bg-white/5 text-blue-400 border border-white/10"
                    : "text-white/40 hover:text-white hover:bg-white/5"
                )}
              >
                {active && (
                  <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-blue-500 rounded-r-full shadow-[0_0_10px_rgba(59,130,246,0.5)]" />
                )}
                <div className={cn(
                  "w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-all duration-300",
                  active
                    ? "bg-blue-500/10 text-blue-400"
                    : "bg-white/5 group-hover:scale-110"
                )}>
                  <Icon className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="truncate">{label}</div>
                  <div className="text-[10px] opacity-40 font-medium truncate">{desc}</div>
                </div>
              </Link>
            );
          })}
        </div>

        {/* ── Output Ops ───────────────────────── */}
        <div className="space-y-1">
          <div className="px-4 mb-2 text-gradient-purple">
            <span className="text-[10px] font-black uppercase tracking-[0.3em] text-white/20">Strategy</span>
          </div>
          {secondaryNav.map(({ href, label, icon: Icon, desc }) => {
            const active = pathname === href || pathname.startsWith(href + "/");
            return (
              <Link
                key={href}
                href={href}
                className={cn(
                  "flex items-center gap-3 px-4 py-3.5 rounded-xl text-sm font-bold transition-all duration-300 group relative overflow-hidden",
                  active
                    ? "bg-white/5 text-purple-400 border border-white/10"
                    : "text-white/40 hover:text-white hover:bg-white/5"
                )}
              >
                {active && (
                  <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-purple-500 rounded-r-full shadow-[0_0_10px_rgba(139,92,246,0.5)]" />
                )}
                <div className={cn(
                  "w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-all duration-300",
                  active
                    ? "bg-purple-500/10 text-purple-400"
                    : "bg-white/5 group-hover:scale-110"
                )}>
                  <Icon className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="truncate">{label}</div>
                  <div className="text-[10px] opacity-40 font-medium truncate">{desc}</div>
                </div>
              </Link>
            );
          })}
        </div>
      </div>

      {/* ── User & Logout ─────────────────────── */}
      <div className="p-4 mt-auto border-t border-white/5 space-y-4">
        <div className="px-4 py-4 rounded-2xl bg-gradient-to-br from-blue-600/10 to-purple-600/10 border border-white/5 relative overflow-hidden group">
          <div className="absolute inset-0 bg-shimmer opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
          <div className="flex items-center gap-3 relative z-10">
            <div className="w-10 h-10 rounded-full bg-white/10 border border-white/10 flex items-center justify-center text-blue-400 font-black">
              A
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-xs font-black text-white truncate">Administrator</div>
              <div className="text-[10px] text-white/30 font-bold uppercase tracking-widest truncate">Pro Workspace</div>
            </div>
          </div>
        </div>

        <button
          onClick={handleLogout}
          className="flex items-center gap-3 px-4 py-3.5 rounded-xl text-sm font-bold text-white/40 hover:text-red-400 hover:bg-red-400/5 transition-all duration-300 w-full group"
        >
          <div className="w-9 h-9 rounded-xl bg-white/5 group-hover:bg-red-400/10 flex items-center justify-center shrink-0 transition-all duration-300">
            <LogOut className="w-5 h-5" />
          </div>
          <span>Sign Out</span>
        </button>
      </div>
    </nav>
  );
}
