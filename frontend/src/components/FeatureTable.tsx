"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Feature } from "@/lib/types";
import { cn, scoreColor, formatNumber } from "@/lib/utils";
import { ArrowUpDown, FileText, Ticket, ChevronUp, ChevronDown } from "lucide-react";

interface Props {
  features: Feature[];
  projectId: string;
}

type SortKey = "priority_rank" | "rice_score" | "ice_score" | "impact";
type SortDir = "asc" | "desc";

export default function FeatureTable({ features, projectId }: Props) {
  const router = useRouter();
  const [sortKey, setSortKey] = useState<SortKey>("priority_rank");
  const [sortDir, setSortDir] = useState<SortDir>("asc");

  const sorted = [...features].sort((a, b) => {
    const av = a[sortKey] ?? 0;
    const bv = b[sortKey] ?? 0;
    return sortDir === "asc" ? (av as number) - (bv as number) : (bv as number) - (av as number);
  });

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir(sortDir === "asc" ? "desc" : "asc");
    } else {
      setSortKey(key);
      setSortDir("desc");
    }
  };

  const SortIcon = ({ k }: { k: SortKey }) => {
    if (sortKey !== k) return <ArrowUpDown className="w-3 h-3 opacity-40" />;
    return sortDir === "asc"
      ? <ChevronUp className="w-3 h-3 text-blue-400" />
      : <ChevronDown className="w-3 h-3 text-blue-400" />;
  };

  if (features.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground text-sm">
        No features yet — run analysis to generate recommendations
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-border/50">
            {([
              ["#", "priority_rank"],
              ["Feature", null],
              ["RICE", "rice_score"],
              ["ICE", "ice_score"],
              ["Impact", "impact"],
              ["Confidence", null],
              ["Effort", null],
              ["Actions", null],
            ] as [string, SortKey | null][]).map(([label, key]) => (
              <th
                key={label}
                onClick={() => key && toggleSort(key)}
                className={cn(
                  "px-3 py-2.5 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider",
                  key && "cursor-pointer hover:text-foreground"
                )}
              >
                <div className="flex items-center gap-1">
                  {label}
                  {key && <SortIcon k={key} />}
                </div>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {sorted.map((f) => (
            <tr
              key={f.id}
              className="border-b border-border/30 hover:bg-accent/30 transition-colors"
            >
              <td className="px-3 py-3">
                <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-blue-500/20 text-blue-400 text-xs font-bold">
                  {f.priority_rank ?? "—"}
                </span>
              </td>
              <td className="px-3 py-3 max-w-48">
                <div className="font-medium truncate">{f.title ?? "Unnamed Feature"}</div>
                <div className="text-xs text-muted-foreground">
                  {f.ai_analysis?.affected_persona ?? ""}
                </div>
              </td>
              <td className="px-3 py-3">
                <span className={cn("font-bold", scoreColor(f.rice_score, 100))}>
                  {f.rice_score.toFixed(1)}
                </span>
              </td>
              <td className="px-3 py-3">
                <span className={cn("font-bold", scoreColor(f.ice_score, 10))}>
                  {f.ice_score.toFixed(1)}
                </span>
              </td>
              <td className="px-3 py-3">
                <div className="flex items-center gap-2">
                  <div className="flex-1 h-1.5 bg-border rounded-full">
                    <div
                      className="h-full bg-blue-500 rounded-full"
                      style={{ width: `${Math.min(f.impact * 10, 100)}%` }}
                    />
                  </div>
                  <span className="text-xs text-muted-foreground w-8">
                    {f.impact.toFixed(1)}
                  </span>
                </div>
              </td>
              <td className="px-3 py-3 text-xs text-muted-foreground">
                {(f.confidence * 100).toFixed(0)}%
              </td>
              <td className="px-3 py-3 text-xs text-muted-foreground">
                {f.effort.toFixed(1)}
              </td>
              <td className="px-3 py-3">
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => router.push(`/prd?feature=${f.id}`)}
                    title="View PRD"
                    className="p-1.5 rounded-md hover:bg-blue-500/20 text-muted-foreground hover:text-blue-400 transition"
                  >
                    <FileText className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => router.push(`/features?id=${f.id}`)}
                    title="View Tickets"
                    className="p-1.5 rounded-md hover:bg-purple-500/20 text-muted-foreground hover:text-purple-400 transition"
                  >
                    <Ticket className="w-3.5 h-3.5" />
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
