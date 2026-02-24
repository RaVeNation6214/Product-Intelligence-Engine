"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Navbar from "@/components/Navbar";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, ReferenceLine, Area, AreaChart
} from "recharts";
import { simulation as simulationApi, projects as projectsApi } from "@/lib/api";
import { getToken, formatCurrency, formatNumber, formatPercent } from "@/lib/utils";
import type { Project, SimulationResult } from "@/lib/types";
import { Loader2, TrendingUp, Users, DollarSign, BarChart3 } from "lucide-react";

export default function SimulatorPage() {
  const router = useRouter();
  const [projectList, setProjectList] = useState<Project[]>([]);
  const [selectedProject, setSelectedProject] = useState<string>("");
  const [params, setParams] = useState({
    current_conversion_rate: 3.0,
    current_retention_rate: 65.0,
    active_users: 10000,
    feature_adoption_percent: 30.0,
    avg_revenue_per_user: 25.0,
  });
  const [result, setResult] = useState<SimulationResult | null>(null);
  const [chartData, setChartData] = useState<Record<string, number>[]>([]);
  const [running, setRunning] = useState(false);
  const [loadingChart, setLoadingChart] = useState(false);

  useEffect(() => {
    if (!getToken()) { router.push("/login"); return; }
    projectsApi.list().then((p) => {
      setProjectList(p);
      if (p.length > 0) setSelectedProject(p[0].id);
    });
  }, []);

  const runSimulation = async () => {
    if (!selectedProject) return;
    setRunning(true);
    try {
      const r = await simulationApi.run({ project_id: selectedProject, ...params });
      setResult(r);
    } finally { setRunning(false); }
  };

  const loadSensitivity = async () => {
    if (!selectedProject) return;
    setLoadingChart(true);
    try {
      const r = await simulationApi.sensitivity({ project_id: selectedProject, ...params });
      setChartData(r.data_points);
    } finally { setLoadingChart(false); }
  };

  const handleParamChange = (key: keyof typeof params, val: number) => {
    setParams((prev) => ({ ...prev, [key]: val }));
  };

  const sliders = [
    { key: "current_conversion_rate" as const, label: "Conversion Rate", min: 0.1, max: 20, step: 0.1, suffix: "%" },
    { key: "current_retention_rate" as const, label: "Retention Rate", min: 10, max: 99, step: 1, suffix: "%" },
    { key: "active_users" as const, label: "Active Users", min: 100, max: 1000000, step: 100, suffix: "" },
    { key: "feature_adoption_percent" as const, label: "Feature Adoption", min: 1, max: 100, step: 1, suffix: "%" },
    { key: "avg_revenue_per_user" as const, label: "Avg Revenue / User", min: 1, max: 500, step: 1, suffix: "$" },
  ];

  return (
    <div className="flex h-screen overflow-hidden">
      <Navbar />
      <main className="page-wrapper">
        <div className="page-content max-w-6xl space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold">Scenario Simulator</h1>
              <p className="text-muted-foreground text-sm mt-1">Model business impact of feature adoption</p>
            </div>
            <select
              value={selectedProject}
              onChange={(e) => setSelectedProject(e.target.value)}
              className="px-3 py-2 rounded-lg bg-card border border-border text-sm focus:outline-none focus:border-blue-500"
            >
              {projectList.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>

          <div className="grid grid-cols-3 gap-6">
            {/* Sliders Panel */}
            <div className="col-span-1 glass-card p-5 space-y-5">
              <h2 className="text-sm font-semibold">Input Parameters</h2>
              {sliders.map(({ key, label, min, max, step, suffix }) => (
                <div key={key}>
                  <div className="flex justify-between text-xs mb-1.5">
                    <span className="text-muted-foreground">{label}</span>
                    <span className="font-semibold">
                      {key === "active_users" ? formatNumber(params[key]) : params[key].toFixed(key === "avg_revenue_per_user" ? 0 : 1)}{suffix}
                    </span>
                  </div>
                  <input
                    type="range" min={min} max={max} step={step}
                    value={params[key]}
                    onChange={(e) => handleParamChange(key, parseFloat(e.target.value))}
                    className="w-full accent-blue-500"
                  />
                  <div className="flex justify-between text-xs text-muted-foreground/50 mt-0.5">
                    <span>{min}{suffix}</span>
                    <span>{key === "active_users" ? formatNumber(max) : max}{suffix}</span>
                  </div>
                </div>
              ))}

              <div className="flex gap-2 pt-2">
                <button
                  onClick={runSimulation}
                  disabled={running || !selectedProject}
                  className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-sm font-semibold transition"
                >
                  {running ? <Loader2 className="w-4 h-4 animate-spin" /> : <TrendingUp className="w-4 h-4" />}
                  Simulate
                </button>
                <button
                  onClick={loadSensitivity}
                  disabled={loadingChart || !selectedProject}
                  className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg bg-card border border-border hover:border-blue-500/50 text-sm transition"
                >
                  {loadingChart ? <Loader2 className="w-4 h-4 animate-spin" /> : <BarChart3 className="w-4 h-4" />}
                  Chart
                </button>
              </div>
            </div>

            {/* Results */}
            <div className="col-span-2 space-y-4">
              {result && (
                <>
                  {/* Metric Cards */}
                  <div className="grid grid-cols-2 gap-3">
                    {[
                      {
                        icon: DollarSign, label: "Revenue Lift",
                        value: `+${formatPercent(result.revenue_lift_percent)}`,
                        sub: `${formatCurrency(result.projected_revenue)} projected`,
                        color: "text-green-400",
                      },
                      {
                        icon: Users, label: "Retention Increase",
                        value: `+${formatPercent(result.retention_increase_percent)}`,
                        sub: "Estimated improvement",
                        color: "text-blue-400",
                      },
                      {
                        icon: TrendingUp, label: "MAU Delta",
                        value: `+${formatNumber(result.mau_delta)}`,
                        sub: "Additional monthly active users",
                        color: "text-purple-400",
                      },
                      {
                        icon: BarChart3, label: "Projected Revenue",
                        value: formatCurrency(result.projected_revenue),
                        sub: `From ${formatCurrency(result.current_revenue)}`,
                        color: "text-yellow-400",
                      },
                    ].map(({ icon: Icon, label, value, sub, color }) => (
                      <div key={label} className="metric-card animate-fade-in">
                        <Icon className={`w-5 h-5 ${color}`} />
                        <div className={`text-2xl font-bold ${color}`}>{value}</div>
                        <div className="text-xs text-muted-foreground">{label}</div>
                        <div className="text-xs text-muted-foreground/70">{sub}</div>
                      </div>
                    ))}
                  </div>

                  {/* Confidence Interval */}
                  <div className="glass-card p-4">
                    <h3 className="text-xs font-semibold text-muted-foreground uppercase mb-3">
                      Revenue Confidence Interval (±15%)
                    </h3>
                    <div className="flex items-center gap-4 text-sm">
                      <div>
                        <div className="text-muted-foreground text-xs">Low</div>
                        <div className="font-semibold text-red-400">
                          {formatCurrency(result.confidence_interval.revenue_low)}
                        </div>
                      </div>
                      <div className="flex-1 h-2 bg-border rounded-full overflow-hidden">
                        <div className="h-full bg-gradient-to-r from-red-500 via-blue-500 to-green-500 rounded-full" />
                      </div>
                      <div className="text-right">
                        <div className="text-muted-foreground text-xs">High</div>
                        <div className="font-semibold text-green-400">
                          {formatCurrency(result.confidence_interval.revenue_high)}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Assumptions */}
                  <div className="glass-card p-4">
                    <h3 className="text-xs font-semibold text-muted-foreground uppercase mb-2">Assumptions</h3>
                    <ul className="space-y-1">
                      {result.assumptions.map((a, i) => (
                        <li key={i} className="text-xs text-muted-foreground flex gap-2">
                          <span className="text-blue-400">·</span> {a}
                        </li>
                      ))}
                    </ul>
                  </div>
                </>
              )}

              {/* Sensitivity Chart */}
              {chartData.length > 0 && (
                <div className="glass-card p-4">
                  <h3 className="text-sm font-semibold mb-4">Revenue Lift vs Feature Adoption %</h3>
                  <ResponsiveContainer width="100%" height={220}>
                    <AreaChart data={chartData}>
                      <defs>
                        <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                          <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                      <XAxis dataKey="adoption_percent" tick={{ fontSize: 11, fill: "#64748b" }} label={{ value: "Adoption %", position: "insideBottom", offset: -2, fill: "#64748b", fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11, fill: "#64748b" }} />
                      <Tooltip
                        contentStyle={{ background: "rgba(15,20,40,0.95)", border: "1px solid rgba(99,179,237,0.2)", borderRadius: 8, fontSize: 12 }}
                        labelStyle={{ color: "#94a3b8" }}
                        itemStyle={{ color: "#e2e8f0" }}
                        formatter={(v: number) => [`${v.toFixed(2)}%`, "Revenue Lift"]}
                        labelFormatter={(l) => `Adoption: ${l}%`}
                      />
                      <Area type="monotone" dataKey="revenue_lift" stroke="#3b82f6" fill="url(#revGrad)" strokeWidth={2} />
                      <ReferenceLine x={params.feature_adoption_percent} stroke="#fbbf24" strokeDasharray="4 4" label={{ value: "Current", fill: "#fbbf24", fontSize: 10 }} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              )}

              {!result && chartData.length === 0 && (
                <div className="glass-card p-16 text-center">
                  <TrendingUp className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="font-semibold">Configure parameters and run simulation</h3>
                  <p className="text-sm text-muted-foreground mt-1">
                    Adjust the sliders and click Simulate to model business impact
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
