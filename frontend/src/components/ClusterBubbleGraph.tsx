"use client";
import { useEffect, useRef } from "react";
import * as d3 from "d3";
import type { Cluster } from "@/lib/types";

interface Props {
  clusters: Cluster[];
}

type ClusterNode = Cluster & d3.SimulationNodeDatum;

export default function ClusterBubbleGraph({ clusters }: Props) {
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (!svgRef.current || clusters.length === 0) return;

    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove();

    const width = svgRef.current.clientWidth || 400;
    const height = 280;

    svg.attr("viewBox", `0 0 ${width} ${height}`);

    const colorScale = d3.scaleSequential(d3.interpolateBlues).domain([0, 10]);

    const sizeScale = d3
      .scaleSqrt()
      .domain([0, d3.max(clusters, (d) => d.frequency) ?? 1])
      .range([20, 70]);

    const nodes: ClusterNode[] = clusters.map((c) => ({ ...c }));

    const simulation = d3
      .forceSimulation<ClusterNode>(nodes)
      .force("charge", d3.forceManyBody<ClusterNode>().strength(5))
      .force("center", d3.forceCenter(width / 2, height / 2))
      .force(
        "collision",
        d3.forceCollide<ClusterNode>((d: ClusterNode) => sizeScale(d.frequency) + 4)
      );

    const groups = svg
      .selectAll<SVGGElement, ClusterNode>("g")
      .data(nodes)
      .join("g")
      .style("cursor", "pointer");

    groups
      .append("circle")
      .attr("r", (d) => sizeScale(d.frequency))
      .attr("fill", (d) => colorScale(d.impact_score))
      .attr("stroke", "rgba(99,179,237,0.3)")
      .attr("stroke-width", 1.5)
      .attr("opacity", 0.85);

    groups
      .append("text")
      .attr("text-anchor", "middle")
      .attr("dy", "0.3em")
      .attr("font-size", "10px")
      .attr("fill", "white")
      .text((d) => {
        const label = d.cluster_label ?? "Cluster";
        const r = sizeScale(d.frequency);
        const maxChars = Math.floor(r / 4);
        return label.length > maxChars ? label.slice(0, maxChars) + "…" : label;
      });

    // Tooltip
    const tooltip = d3
      .select("body")
      .append("div")
      .style("position", "absolute")
      .style("visibility", "hidden")
      .style("background", "rgba(15,20,40,0.95)")
      .style("border", "1px solid rgba(99,179,237,0.3)")
      .style("padding", "8px 12px")
      .style("border-radius", "8px")
      .style("font-size", "12px")
      .style("color", "#e2e8f0")
      .style("pointer-events", "none")
      .style("z-index", "9999");

    groups
      .on("mouseover", (_event: MouseEvent, d: ClusterNode) => {
        tooltip
          .html(
            `<strong>${d.cluster_label ?? "Cluster"}</strong><br/>
             Frequency: ${d.frequency}<br/>
             Impact: ${d.impact_score.toFixed(2)}/10<br/>
             Sentiment: ${d.avg_sentiment.toFixed(2)}`
          )
          .style("visibility", "visible");
      })
      .on("mousemove", (event: MouseEvent) => {
        tooltip
          .style("top", `${event.pageY - 10}px`)
          .style("left", `${event.pageX + 15}px`);
      })
      .on("mouseout", () => {
        tooltip.style("visibility", "hidden");
      });

    simulation.on("tick", () => {
      groups.attr("transform", (d: ClusterNode) => {
        const cx = Math.max(70, Math.min(width - 70, d.x ?? 0));
        const cy = Math.max(70, Math.min(height - 70, d.y ?? 0));
        return `translate(${cx},${cy})`;
      });
    });

    return () => {
      tooltip.remove();
      simulation.stop();
    };
  }, [clusters]);

  if (clusters.length === 0) {
    return (
      <div className="flex items-center justify-center h-64 text-muted-foreground text-sm">
        Run analysis to see cluster map
      </div>
    );
  }

  return <svg ref={svgRef} className="w-full" style={{ height: 280 }} />;
}
