"use client";
import { useEffect, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Navbar from "@/components/Navbar";
import { features as featuresApi, projects as projectsApi } from "@/lib/api";
import { getToken } from "@/lib/utils";
import type { Project, Feature } from "@/lib/types";
import { Loader2, Download, Wand2, ChevronRight, FileText } from "lucide-react";

// ── Inner component needs Suspense for useSearchParams ──────
function PRDContent() {
  const router = useRouter();
  const params = useSearchParams();
  const initialFeatureId = params.get("feature");

  const [projectList, setProjectList] = useState<Project[]>([]);
  const [selectedProject, setSelectedProject] = useState<string>("");
  const [featureList, setFeatureList] = useState<Feature[]>([]);
  const [selectedFeature, setSelectedFeature] = useState<Feature | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    if (!getToken()) { router.push("/login"); return; }
    projectsApi.list().then(async (p) => {
      setProjectList(p);
      if (p.length > 0) {
        const pid = p[0].id;
        setSelectedProject(pid);
        const fs = await featuresApi.list(pid);
        setFeatureList(fs);
        if (initialFeatureId) {
          const f = fs.find((x) => x.id === initialFeatureId) ?? fs[0];
          setSelectedFeature(f ?? null);
        } else if (fs.length > 0) {
          setSelectedFeature(fs[0]);
        }
      }
    }).finally(() => setLoading(false));
  }, [router]);

  const loadFeatures = async (pid: string) => {
    const fs = await featuresApi.list(pid);
    setFeatureList(fs);
    setSelectedFeature(fs[0] ?? null);
  };

  const handleGeneratePRD = async () => {
    if (!selectedFeature) return;
    setGenerating(true);
    try {
      const updated = await featuresApi.generatePRD(selectedFeature.id);
      setSelectedFeature(updated);
      setFeatureList((prev) => prev.map((f) => f.id === updated.id ? updated : f));
    } finally { setGenerating(false); }
  };

  const handleExportMarkdown = async () => {
    if (!selectedFeature) return;
    const md = await featuresApi.exportPRDMarkdown(selectedFeature.id);
    const blob = new Blob([md], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `prd-${(selectedFeature.title ?? "feature").replace(/\s+/g, "-").toLowerCase()}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const prd = selectedFeature?.prd_json;

  if (loading) return (
    <div className="flex items-center justify-center h-screen">
      <Loader2 className="w-8 h-8 animate-spin text-blue-400" />
    </div>
  );

  return (
    <div className="flex h-screen overflow-hidden bg-background bg-mesh">
      <Navbar />

      <main className="page-wrapper flex overflow-hidden">
        {/* ── Feature Sidebar ──────────────────────── */}
        <div className="w-72 shrink-0 border-r border-border/40 overflow-y-auto flex flex-col">
          <div className="p-5 border-b border-border/40">
            <div className="flex items-center gap-2 mb-3">
              <FileText className="w-4 h-4 text-purple-400" />
              <span className="font-bold text-sm">PRD Editor</span>
            </div>
            <select
              value={selectedProject}
              onChange={(e) => { setSelectedProject(e.target.value); loadFeatures(e.target.value); }}
              className="input-field text-sm py-2"
            >
              {projectList.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-1">
            <p className="section-title px-2 mb-2">Features</p>
            {featureList.map((f) => (
              <button
                key={f.id}
                onClick={() => setSelectedFeature(f)}
                className={`w-full text-left px-3 py-3 rounded-xl text-sm transition-all duration-200 ${
                  selectedFeature?.id === f.id
                    ? "bg-purple-500/10 text-purple-400 border border-purple-500/20"
                    : "text-muted-foreground hover:text-foreground hover:bg-accent"
                }`}
              >
                <div className="flex items-center gap-2 mb-0.5">
                  <span className="font-bold text-xs opacity-60">#{f.priority_rank}</span>
                  <span className="font-semibold truncate">{f.title ?? "Unnamed"}</span>
                </div>
                <div className={`text-xs mt-0.5 ${f.prd_json ? "text-green-400" : "text-muted-foreground/50"}`}>
                  {f.prd_json ? "✓ PRD ready" : "No PRD yet"}
                </div>
              </button>
            ))}
            {featureList.length === 0 && (
              <p className="text-xs text-muted-foreground px-3 py-4 text-center">No features yet — run analysis first</p>
            )}
          </div>
        </div>

        {/* ── PRD Content ──────────────────────────── */}
        <div className="flex-1 overflow-y-auto">
          {selectedFeature ? (
            <div className="p-8 max-w-4xl mx-auto space-y-6">
              {/* Header */}
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h1 className="text-2xl font-black">{selectedFeature.title ?? "Feature PRD"}</h1>
                  <div className="flex items-center gap-3 mt-2">
                    <span className="badge-purple">Rank #{selectedFeature.priority_rank}</span>
                    <span className="badge-blue">RICE {selectedFeature.rice_score.toFixed(1)}</span>
                    <span className="badge-green">Impact {selectedFeature.impact.toFixed(1)}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {prd && (
                    <button
                      onClick={handleExportMarkdown}
                      className="btn-secondary flex items-center gap-2 text-sm py-2 px-4"
                    >
                      <Download className="w-4 h-4" /> Export MD
                    </button>
                  )}
                  <button
                    onClick={handleGeneratePRD}
                    disabled={generating}
                    className="btn-primary flex items-center gap-2 text-sm py-2 px-4"
                  >
                    {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Wand2 className="w-4 h-4" />}
                    {prd ? "Regenerate" : "Generate PRD"}
                  </button>
                </div>
              </div>

              {prd ? (
                <div className="space-y-4">
                  {/* Text sections */}
                  {[
                    { title: "Overview", content: prd.overview, color: "text-blue-400" },
                    { title: "Background", content: prd.background, color: "text-cyan-400" },
                    { title: "Problem Statement", content: prd.problem, color: "text-red-400" },
                    { title: "Rollout Plan", content: prd.rollout_plan, color: "text-green-400" },
                  ].map(({ title, content, color }) => content && (
                    <div key={title} className="glass-card p-5">
                      <h3 className={`font-bold text-sm ${color} mb-2`}>{title}</h3>
                      <p className="text-muted-foreground leading-relaxed">{content}</p>
                    </div>
                  ))}

                  {/* List sections */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {[
                      { title: "Goals", items: prd.goals, color: "text-green-400" },
                      { title: "Non-Goals", items: prd.non_goals, color: "text-red-400" },
                      { title: "Requirements", items: prd.requirements, color: "text-blue-400" },
                      { title: "Technical Considerations", items: prd.technical_considerations, color: "text-purple-400" },
                      { title: "Success Metrics", items: prd.metrics, color: "text-yellow-400" },
                      { title: "Risks", items: prd.risks, color: "text-orange-400" },
                    ].map(({ title, items, color }) => items && items.length > 0 && (
                      <div key={title} className="glass-card p-5">
                        <h3 className={`font-bold text-sm ${color} mb-3`}>{title}</h3>
                        <ul className="space-y-2">
                          {items.map((item, i) => (
                            <li key={i} className="flex gap-2 text-sm text-muted-foreground">
                              <ChevronRight className={`w-3.5 h-3.5 ${color} mt-0.5 shrink-0`} />
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="glass-card p-16 text-center">
                  <div className="w-16 h-16 rounded-2xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center mx-auto mb-4">
                    <Wand2 className="w-8 h-8 text-purple-400" />
                  </div>
                  <h3 className="font-bold text-lg">No PRD generated yet</h3>
                  <p className="text-muted-foreground mt-2 mb-6 max-w-sm mx-auto">
                    Click &quot;Generate PRD&quot; to create a structured requirements document using Gemini AI
                  </p>
                  <button onClick={handleGeneratePRD} disabled={generating} className="btn-primary">
                    {generating ? <><Loader2 className="w-4 h-4 animate-spin" /> Generating...</> : <><Wand2 className="w-4 h-4" /> Generate PRD</>}
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center justify-center h-full text-center">
              <div>
                <div className="w-16 h-16 rounded-2xl bg-card border border-border flex items-center justify-center mx-auto mb-4">
                  <FileText className="w-8 h-8 text-muted-foreground/40" />
                </div>
                <h3 className="font-bold">Select a feature</h3>
                <p className="text-muted-foreground text-sm mt-1">Choose a feature from the sidebar to view its PRD</p>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

export default function PRDPage() {
  return (
    <Suspense fallback={
      <div className="flex items-center justify-center h-screen">
        <Loader2 className="w-8 h-8 animate-spin text-blue-400" />
      </div>
    }>
      <PRDContent />
    </Suspense>
  );
}
