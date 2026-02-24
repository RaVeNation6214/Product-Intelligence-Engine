"use client";
import { useEffect, useState, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Navbar from "@/components/Navbar";
import { features as featuresApi, projects as projectsApi, tickets as ticketsApi } from "@/lib/api";
import { getToken, scoreColor, cn } from "@/lib/utils";
import type { Project, Feature, Ticket } from "@/lib/types";
import { Loader2, RefreshCw, Wand2, Ticket as TicketIcon, Download, ChevronDown, ChevronUp } from "lucide-react";

export default function FeaturesPage() {
  const router = useRouter();
  const params = useSearchParams();
  const [projectList, setProjectList] = useState<Project[]>([]);
  const [selected, setSelected] = useState<string>("");
  const [featureList, setFeatureList] = useState<Feature[]>([]);
  const [ticketMap, setTicketMap] = useState<Record<string, Ticket[]>>({});
  const [expanded, setExpanded] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [generatingPRD, setGeneratingPRD] = useState<string | null>(null);
  const [generatingTickets, setGeneratingTickets] = useState<string | null>(null);
  const [weights, setWeights] = useState({ reach_weight: 1, impact_weight: 1, confidence_weight: 1, effort_weight: 1 });
  const [recalculating, setRecalculating] = useState(false);

  useEffect(() => {
    if (!getToken()) { router.push("/login"); return; }
    projectsApi.list().then((p) => {
      setProjectList(p);
      if (p.length > 0) {
        const pid = p[0].id;
        setSelected(pid);
        loadFeatures(pid);
      }
    }).finally(() => setLoading(false));
  }, []);

  const loadFeatures = async (pid: string) => {
    try {
      const data = await featuresApi.list(pid);
      setFeatureList(data);
    } catch { setFeatureList([]); }
  };

  const handleGeneratePRD = async (featureId: string) => {
    setGeneratingPRD(featureId);
    try {
      const updated = await featuresApi.generatePRD(featureId);
      setFeatureList((prev) => prev.map((f) => f.id === featureId ? updated : f));
    } finally { setGeneratingPRD(null); }
  };

  const handleGenerateTickets = async (featureId: string) => {
    setGeneratingTickets(featureId);
    try {
      const t = await ticketsApi.generate(featureId);
      setTicketMap((prev) => ({ ...prev, [featureId]: t }));
    } finally { setGeneratingTickets(null); }
  };

  const handleRecalculate = async () => {
    if (!selected) return;
    setRecalculating(true);
    try {
      await featuresApi.recalculate(selected, weights);
      await loadFeatures(selected);
    } finally { setRecalculating(false); }
  };

  const handleExportCSV = async (featureId: string) => {
    const csv = await ticketsApi.exportCSV(featureId);
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `tickets-${featureId.slice(0, 8)}.csv`; a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) return (
    <div className="flex items-center justify-center h-screen">
      <Loader2 className="w-8 h-8 animate-spin text-blue-400" />
    </div>
  );

  return (
    <div className="flex h-screen overflow-hidden">
      <Navbar />
      <main className="page-wrapper">
        <div className="page-content max-w-5xl space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold">Feature Lab</h1>
              <p className="text-muted-foreground text-sm mt-1">RICE/ICE scoring · PRD generation · Ticket creation</p>
            </div>
            <select
              value={selected}
              onChange={(e) => { setSelected(e.target.value); loadFeatures(e.target.value); }}
              className="px-3 py-2 rounded-lg bg-card border border-border text-sm focus:outline-none focus:border-blue-500"
            >
              {projectList.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>

          {/* RICE Weights Panel */}
          <div className="glass-card p-4">
            <h2 className="text-sm font-semibold mb-4">RICE Weight Adjustment</h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {(["reach_weight", "impact_weight", "confidence_weight", "effort_weight"] as const).map((key) => (
                <div key={key}>
                  <div className="flex justify-between text-xs text-muted-foreground mb-1.5">
                    <span className="capitalize">{key.replace("_weight", "")}</span>
                    <span className="font-semibold text-foreground">{weights[key].toFixed(1)}x</span>
                  </div>
                  <input
                    type="range" min={0.1} max={3} step={0.1}
                    value={weights[key]}
                    onChange={(e) => setWeights((w) => ({ ...w, [key]: parseFloat(e.target.value) }))}
                    className="w-full accent-blue-500"
                  />
                </div>
              ))}
            </div>
            <button
              onClick={handleRecalculate}
              disabled={recalculating}
              className="mt-4 flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-sm transition"
            >
              {recalculating ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
              Recalculate Scores
            </button>
          </div>

          {/* Feature Cards */}
          <div className="space-y-3">
            {featureList.length === 0 ? (
              <div className="glass-card p-8 text-center text-muted-foreground text-sm">
                No features yet — run analysis from the Dashboard first
              </div>
            ) : featureList.map((f) => (
              <div key={f.id} className="glass-card overflow-hidden">
                {/* Feature Header */}
                <div
                  className="flex items-center gap-4 p-4 cursor-pointer hover:bg-accent/20 transition"
                  onClick={() => setExpanded(expanded === f.id ? null : f.id)}
                >
                  <span className="text-2xl font-bold text-blue-400 w-6 text-center">
                    {f.priority_rank ?? "—"}
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold truncate">{f.title ?? "Unnamed Feature"}</div>
                    <div className="text-xs text-muted-foreground mt-0.5">
                      {f.ai_analysis?.problem_statement?.slice(0, 80) ?? ""}
                    </div>
                  </div>
                  <div className="flex items-center gap-4 shrink-0 text-sm">
                    <div className="text-center">
                      <div className={`font-bold ${scoreColor(f.rice_score, 100)}`}>{f.rice_score.toFixed(1)}</div>
                      <div className="text-xs text-muted-foreground">RICE</div>
                    </div>
                    <div className="text-center">
                      <div className={`font-bold ${scoreColor(f.ice_score, 10)}`}>{f.ice_score.toFixed(1)}</div>
                      <div className="text-xs text-muted-foreground">ICE</div>
                    </div>
                    <div className="text-center">
                      <div className="font-bold">{f.impact.toFixed(1)}</div>
                      <div className="text-xs text-muted-foreground">Impact</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={(e) => { e.stopPropagation(); handleGeneratePRD(f.id); }}
                      disabled={generatingPRD === f.id}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-blue-500/20 hover:bg-blue-500/30 text-blue-400 text-xs transition"
                      title="Generate PRD"
                    >
                      {generatingPRD === f.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Wand2 className="w-3.5 h-3.5" />}
                      PRD
                    </button>
                    <button
                      onClick={(e) => { e.stopPropagation(); handleGenerateTickets(f.id); }}
                      disabled={generatingTickets === f.id}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-purple-500/20 hover:bg-purple-500/30 text-purple-400 text-xs transition"
                      title="Generate Tickets"
                    >
                      {generatingTickets === f.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <TicketIcon className="w-3.5 h-3.5" />}
                      Tickets
                    </button>
                  </div>
                  {expanded === f.id ? <ChevronUp className="w-4 h-4 text-muted-foreground" /> : <ChevronDown className="w-4 h-4 text-muted-foreground" />}
                </div>

                {/* Expanded Detail */}
                {expanded === f.id && (
                  <div className="border-t border-border/50 p-4 space-y-4 bg-accent/10">
                    {f.ai_analysis && (
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <div className="text-xs font-semibold text-muted-foreground uppercase mb-1">Problem</div>
                          <p className="text-sm">{f.ai_analysis.problem_statement}</p>
                        </div>
                        <div>
                          <div className="text-xs font-semibold text-muted-foreground uppercase mb-1">Solution</div>
                          <p className="text-sm">{f.ai_analysis.proposed_solution}</p>
                        </div>
                        <div>
                          <div className="text-xs font-semibold text-muted-foreground uppercase mb-1">Affected Persona</div>
                          <p className="text-sm">{f.ai_analysis.affected_persona}</p>
                        </div>
                        <div>
                          <div className="text-xs font-semibold text-muted-foreground uppercase mb-1">Acceptance Criteria</div>
                          <ul className="text-sm space-y-1">
                            {f.ai_analysis.acceptance_criteria.slice(0, 3).map((ac, i) => (
                              <li key={i} className="flex gap-2"><span className="text-blue-400">✓</span>{ac}</li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    )}

                    {/* Tickets */}
                    {ticketMap[f.id] && ticketMap[f.id].length > 0 && (
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <div className="text-xs font-semibold text-muted-foreground uppercase">Tickets ({ticketMap[f.id].length})</div>
                          <button
                            onClick={() => handleExportCSV(f.id)}
                            className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition"
                          >
                            <Download className="w-3 h-3" /> Export CSV
                          </button>
                        </div>
                        <div className="space-y-1.5">
                          {ticketMap[f.id].map((t) => (
                            <div key={t.id} className={cn("flex items-center gap-3 px-3 py-2 rounded-lg text-sm", {
                              "bg-yellow-500/10 border border-yellow-500/20": t.ticket_type === "epic",
                              "bg-blue-500/10 border border-blue-500/20": t.ticket_type === "story",
                              "bg-accent/30": t.ticket_type === "task",
                            })}>
                              <span className={cn("text-xs px-1.5 py-0.5 rounded font-medium", {
                                "text-yellow-400": t.ticket_type === "epic",
                                "text-blue-400": t.ticket_type === "story",
                                "text-muted-foreground": t.ticket_type === "task",
                              })}>
                                {t.ticket_type.toUpperCase()}
                              </span>
                              <span className="flex-1 truncate">{t.title}</span>
                              <span className="text-xs text-muted-foreground">{t.story_points} pts</span>
                              <span className={cn("text-xs px-2 py-0.5 rounded-full", {
                                "text-red-400 bg-red-400/10": t.priority === "high",
                                "text-yellow-400 bg-yellow-400/10": t.priority === "medium",
                                "text-green-400 bg-green-400/10": t.priority === "low",
                              })}>
                                {t.priority}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
