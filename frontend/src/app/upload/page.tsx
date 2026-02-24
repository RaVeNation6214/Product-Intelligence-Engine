"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Navbar from "@/components/Navbar";
import UploadZone from "@/components/UploadZone";
import { projects as projectsApi, feedback as feedbackApi } from "@/lib/api";
import { getToken } from "@/lib/utils";
import type { Project, FeedbackEntry } from "@/lib/types";
import { Loader2, Trash2, RefreshCw } from "lucide-react";

export default function UploadPage() {
  const router = useRouter();
  const [projectList, setProjectList] = useState<Project[]>([]);
  const [selected, setSelected] = useState<string>("");
  const [feedbackList, setFeedbackList] = useState<FeedbackEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (!getToken()) { router.push("/login"); return; }
    projectsApi.list().then((p) => {
      setProjectList(p);
      if (p.length > 0) {
        setSelected(p[0].id);
        loadFeedback(p[0].id);
      }
    }).finally(() => setLoading(false));
  }, []);

  const loadFeedback = async (pid: string) => {
    try {
      const data = await feedbackApi.list(pid, 0, 50);
      setFeedbackList(data);
    } catch { setFeedbackList([]); }
  };

  const handleSelect = (pid: string) => {
    setSelected(pid);
    loadFeedback(pid);
  };

  const handleDelete = async (id: string) => {
    await feedbackApi.delete(id);
    setFeedbackList((prev) => prev.filter((f) => f.id !== id));
  };

  const handleRefresh = async () => {
    if (!selected) return;
    setRefreshing(true);
    await loadFeedback(selected);
    setRefreshing(false);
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
        <div className="page-content max-w-4xl space-y-6">
          <div>
            <h1 className="text-2xl font-bold">Upload Center</h1>
            <p className="text-muted-foreground text-sm mt-1">
              Ingest user feedback — interviews, reviews, support tickets, analytics
            </p>
          </div>

          {/* Project Selector */}
          <div className="glass-card p-4">
            <label className="block text-sm font-medium mb-2">Select Project</label>
            <select
              value={selected}
              onChange={(e) => handleSelect(e.target.value)}
              className="w-full px-3 py-2.5 rounded-lg bg-background border border-border text-sm focus:outline-none focus:border-blue-500"
            >
              {projectList.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>

          {/* Upload Zone */}
          {selected && (
            <div className="glass-card p-6">
              <h2 className="text-sm font-semibold mb-4">Upload Feedback Files</h2>
              <UploadZone
                projectId={selected}
                onSuccess={() => loadFeedback(selected)}
              />
            </div>
          )}

          {/* Feedback List */}
          <div className="glass-card p-4">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-semibold">
                Ingested Feedback ({feedbackList.length})
              </h2>
              <button
                onClick={handleRefresh}
                disabled={refreshing}
                className="p-1.5 rounded-md hover:bg-accent text-muted-foreground transition"
              >
                <RefreshCw className={`w-4 h-4 ${refreshing ? "animate-spin" : ""}`} />
              </button>
            </div>
            {feedbackList.length === 0 ? (
              <p className="text-center py-8 text-muted-foreground text-sm">
                No feedback uploaded yet
              </p>
            ) : (
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {feedbackList.map((fb) => (
                  <div key={fb.id} className="flex items-start gap-3 p-3 rounded-lg bg-accent/20 hover:bg-accent/40 transition group">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xs px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-400">
                          {fb.source_type}
                        </span>
                        {fb.sentiment_score !== undefined && fb.sentiment_score !== null && (
                          <span className={`text-xs ${fb.sentiment_score > 0 ? "text-green-400" : fb.sentiment_score < 0 ? "text-red-400" : "text-yellow-400"}`}>
                            {fb.sentiment_score > 0 ? "+" : ""}{fb.sentiment_score.toFixed(2)}
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-muted-foreground line-clamp-2">
                        {fb.cleaned_text ?? fb.raw_text}
                      </p>
                    </div>
                    <button
                      onClick={() => handleDelete(fb.id)}
                      className="shrink-0 p-1 opacity-0 group-hover:opacity-100 hover:text-red-400 transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
