"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Navbar from "@/components/Navbar";
import ClusterBubbleGraph from "@/components/ClusterBubbleGraph";
import SentimentChart from "@/components/SentimentChart";
import FeatureTable from "@/components/FeatureTable";
import { projects as projectsApi, analysis as analysisApi, features as featuresApi } from "@/lib/api";
import { getToken, formatNumber } from "@/lib/utils";
import type { Project, Cluster, Feature, SentimentDistribution } from "@/lib/types";
import {
  Plus, Loader2, BarChart3, MessageSquare,
  Layers, Trophy, X, Zap, TrendingUp, FolderOpen, RefreshCw
} from "lucide-react";

export default function DashboardPage() {
  const router = useRouter();
  const [projectList, setProjectList] = useState<Project[]>([]);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [clusters, setClusters] = useState<Cluster[]>([]);
  const [featureList, setFeatureList] = useState<Feature[]>([]);
  const [sentimentData, setSentimentData] = useState<SentimentDistribution | null>(null);
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [showNewProject, setShowNewProject] = useState(false);
  const [newProjectName, setNewProjectName] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!getToken()) { router.push("/login"); return; }
    loadProjects();
  }, [router]);

  const loadProjects = async () => {
    try {
      const data = await projectsApi.list();
      setProjectList(data);
      if (data.length > 0) {
        setSelectedProject(data[0]);
        loadProjectData(data[0].id);
      }
    } catch { setError("Failed to load projects"); }
    finally { setLoading(false); }
  };

  const loadProjectData = async (pid: string) => {
    try {
      const [c, f, s] = await Promise.all([
        analysisApi.clusters(pid),
        featuresApi.list(pid),
        analysisApi.sentiment(pid),
      ]);
      setClusters(c);
      setFeatureList(f);
      setSentimentData(s);
    } catch { /* ignore — no analysis run yet */ }
  };

  const handleRunAnalysis = async () => {
    if (!selectedProject) return;
    setAnalyzing(true);
    try {
      await analysisApi.runSync(selectedProject.id);
      await loadProjectData(selectedProject.id);
      await loadProjects();
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { detail?: string } } })?.response?.data?.detail;
      setError(msg || "Analysis failed. Check that feedback has been uploaded.");
    } finally { setAnalyzing(false); }
  };

  const handleCreateProject = async () => {
    if (!newProjectName.trim()) return;
    try {
      const p = await projectsApi.create(newProjectName);
      setProjectList([p, ...projectList]);
      setSelectedProject(p);
      setClusters([]); setFeatureList([]); setSentimentData(null);
      setShowNewProject(false);
      setNewProjectName("");
    } catch { setError("Failed to create project"); }
  };

  const selectProject = (p: Project) => {
    setSelectedProject(p);
    setClusters([]); setFeatureList([]); setSentimentData(null);
    loadProjectData(p.id);
  };

  // ── Loading screen ───────────────────────────────
  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-background">
        <div className="text-center space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-600 to-blue-400 flex items-center justify-center mx-auto shadow-lg shadow-blue-500/30">
            <Zap className="w-8 h-8 text-white" />
          </div>
          <Loader2 className="w-6 h-6 animate-spin text-blue-400 mx-auto" />
          <p className="text-muted-foreground text-sm">Loading your workspace...</p>
        </div>
      </div>
    );
  }

  const sentimentValue = sentimentData
    ? `${(sentimentData.avg_sentiment * 100).toFixed(0)}%`
    : "—";
  const sentimentPositive = sentimentData ? sentimentData.avg_sentiment > 0 : true;

  const metrics = [
    {
      label: "Feedback Entries",
      value: formatNumber(selectedProject?.feedback_count ?? 0),
      icon: MessageSquare,
      iconColor: "text-blue-400",
      bg: "from-blue-600/15 to-transparent",
      border: "border-blue-500/15",
    },
    {
      label: "Clusters Found",
      value: formatNumber(clusters.length),
      icon: Layers,
      iconColor: "text-purple-400",
      bg: "from-purple-600/15 to-transparent",
      border: "border-purple-500/15",
    },
    {
      label: "Features Ranked",
      value: formatNumber(featureList.length),
      icon: Trophy,
      iconColor: "text-yellow-400",
      bg: "from-yellow-600/15 to-transparent",
      border: "border-yellow-500/15",
    },
    {
      label: "Avg Sentiment",
      value: sentimentValue,
      icon: TrendingUp,
      iconColor: sentimentPositive ? "text-green-400" : "text-red-400",
      bg: sentimentPositive ? "from-green-600/15 to-transparent" : "from-red-600/15 to-transparent",
      border: sentimentPositive ? "border-green-500/15" : "border-red-500/15",
    },
  ];

  return (
    <div className="flex h-screen overflow-hidden bg-background bg-mesh">
      <Navbar />

      <main className="page-wrapper">
        <div className="page-content space-y-7">

          {/* ── Page Header ─────────────────────────── */}
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-black">Dashboard</h1>
              <p className="text-muted-foreground mt-1">
                {selectedProject ? `Active: ${selectedProject.name}` : "Create a project to get started"}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={() => setShowNewProject(true)}
                className="btn-secondary flex items-center gap-2"
              >
                <Plus className="w-4 h-4" /> New Project
              </button>
              {selectedProject && (
                <button
                  onClick={handleRunAnalysis}
                  disabled={analyzing || !selectedProject.feedback_count}
                  className="btn-primary flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {analyzing
                    ? <><Loader2 className="w-4 h-4 animate-spin" /> Analyzing...</>
                    : <><Zap className="w-4 h-4" /> Run Analysis</>}
                </button>
              )}
            </div>
          </div>

          {/* ── Error banner ───────────────────────── */}
          {error && (
            <div className="flex items-center gap-3 p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
              <span className="flex-1">{error}</span>
              <button onClick={() => setError("")} className="hover:text-red-300 transition shrink-0">
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* ── New Project Form ───────────────────── */}
          {showNewProject && (
            <div className="glass-card p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-lg">Create New Project</h3>
                <button onClick={() => setShowNewProject(false)} className="text-muted-foreground hover:text-foreground transition">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <input
                autoFocus
                value={newProjectName}
                onChange={(e) => setNewProjectName(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleCreateProject()}
                placeholder="e.g. Mobile App Q4 2024"
                className="input-field"
              />
              <div className="flex gap-3">
                <button onClick={handleCreateProject} className="btn-primary">Create Project</button>
                <button onClick={() => setShowNewProject(false)} className="btn-secondary">Cancel</button>
              </div>
            </div>
          )}

          {/* ── Project Tabs ───────────────────────── */}
          {projectList.length > 0 && (
            <div className="glass-card px-4 py-3">
              <div className="flex items-center gap-3 mb-3">
                <FolderOpen className="w-4 h-4 text-muted-foreground" />
                <span className="section-title">Projects</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {projectList.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => selectProject(p)}
                    className={`px-4 py-2 rounded-xl text-sm font-semibold border transition-all duration-200 ${
                      selectedProject?.id === p.id
                        ? "bg-blue-500/10 text-blue-400 border-blue-500/25"
                        : "text-muted-foreground border-transparent bg-accent/50 hover:text-foreground hover:border-border"
                    }`}
                  >
                    {p.name}
                    <span className="ml-2 opacity-50 text-xs font-normal">{p.feedback_count}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {selectedProject ? (
            <>
              {/* ── Metric Cards ───────────────────── */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {metrics.map(({ label, value, icon: Icon, iconColor, bg, border }) => (
                  <div
                    key={label}
                    className={`metric-card border ${border} bg-gradient-to-br ${bg}`}
                  >
                    <div className="flex items-center justify-between">
                      <Icon className={`w-5 h-5 ${iconColor}`} />
                    </div>
                    <div className="text-4xl font-black tracking-tight">{value}</div>
                    <div className="text-sm text-muted-foreground font-medium">{label}</div>
                  </div>
                ))}
              </div>

              {/* ── Charts ─────────────────────────── */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <div className="glass-card p-6">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                      <Layers className="w-4 h-4 text-purple-400" />
                      <h3 className="font-bold">Cluster Map</h3>
                    </div>
                    <span className="badge-purple">{clusters.length} clusters</span>
                  </div>
                  <ClusterBubbleGraph clusters={clusters} />
                </div>

                <div className="glass-card p-6">
                  <div className="flex items-center gap-2 mb-4">
                    <BarChart3 className="w-4 h-4 text-blue-400" />
                    <h3 className="font-bold">Sentiment Distribution</h3>
                  </div>
                  <SentimentChart data={sentimentData} />
                </div>
              </div>

              {/* ── Feature Roadmap ─────────────────── */}
              <div className="glass-card p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <Trophy className="w-4 h-4 text-yellow-400" />
                    <h3 className="font-bold">Feature Roadmap</h3>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="badge-yellow">{featureList.length} features · ranked by RICE</span>
                    <button
                      onClick={() => loadProjectData(selectedProject.id)}
                      className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-accent transition"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                {featureList.length > 0 ? (
                  <FeatureTable features={featureList} projectId={selectedProject.id} />
                ) : (
                  <div className="py-12 text-center">
                    <Trophy className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
                    <p className="text-muted-foreground text-sm">
                      No features yet — upload feedback and run analysis to generate ranked features.
                    </p>
                  </div>
                )}
              </div>
            </>
          ) : (
            /* ── Empty State ───────────────────────── */
            <div className="flex flex-col items-center justify-center py-24 text-center">
              <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-blue-600/20 to-purple-600/20 border border-blue-500/20 flex items-center justify-center mb-6">
                <BarChart3 className="w-10 h-10 text-blue-400/50" />
              </div>
              <h3 className="text-xl font-bold mb-2">No project selected</h3>
              <p className="text-muted-foreground mb-6 max-w-sm">
                Create your first project, upload feedback, then run analysis to discover insights.
              </p>
              <button onClick={() => setShowNewProject(true)} className="btn-primary flex items-center gap-2">
                <Plus className="w-4 h-4" /> Create Project
              </button>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
