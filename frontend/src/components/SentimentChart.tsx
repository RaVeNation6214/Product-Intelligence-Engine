"use client";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend, BarChart, Bar, XAxis, YAxis, CartesianGrid } from "recharts";
import type { SentimentDistribution } from "@/lib/types";

interface Props {
  data: SentimentDistribution | null;
}

const COLORS = {
  positive: "#34d399",
  neutral: "#fbbf24",
  negative: "#f87171",
};

export default function SentimentChart({ data }: Props) {
  if (!data || data.total_scored === 0) {
    return (
      <div className="flex items-center justify-center h-64 text-muted-foreground text-sm">
        No sentiment data yet
      </div>
    );
  }

  const pieData = [
    { name: "Positive", value: data.distribution.positive, color: COLORS.positive },
    { name: "Neutral", value: data.distribution.neutral, color: COLORS.neutral },
    { name: "Negative", value: data.distribution.negative, color: COLORS.negative },
  ].filter((d) => d.value > 0);

  // Histogram of raw scores
  const buckets = Array.from({ length: 10 }, (_, i) => ({
    range: `${((i - 5) * 0.2).toFixed(1)}`,
    count: 0,
  }));
  data.scores.forEach((score) => {
    const idx = Math.min(9, Math.max(0, Math.floor((score + 1) * 5)));
    buckets[idx].count += 1;
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-6">
        <div style={{ width: 130, height: 130 }}>
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={pieData} cx="50%" cy="50%" innerRadius={35} outerRadius={55} paddingAngle={3} dataKey="value">
                {pieData.map((entry) => (
                  <Cell key={entry.name} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{ background: "rgba(15,20,40,0.95)", border: "1px solid rgba(99,179,237,0.2)", borderRadius: 8 }}
                itemStyle={{ color: "#e2e8f0" }}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="space-y-2 text-sm">
          {pieData.map((d) => (
            <div key={d.name} className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full" style={{ background: d.color }} />
              <span className="text-muted-foreground">{d.name}</span>
              <span className="font-semibold ml-auto">{d.value}</span>
            </div>
          ))}
          <div className="pt-1 border-t border-border/50">
            <span className="text-xs text-muted-foreground">Avg score: </span>
            <span className={`text-xs font-semibold ${data.avg_sentiment > 0 ? "text-green-400" : "text-red-400"}`}>
              {data.avg_sentiment.toFixed(3)}
            </span>
          </div>
        </div>
      </div>

      <div style={{ height: 80 }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={buckets} barSize={12}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
            <XAxis dataKey="range" tick={{ fontSize: 9, fill: "#64748b" }} />
            <YAxis tick={{ fontSize: 9, fill: "#64748b" }} />
            <Bar dataKey="count" fill="#3b82f6" radius={[2, 2, 0, 0]} opacity={0.8} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
