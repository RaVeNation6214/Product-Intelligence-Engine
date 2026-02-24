import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatNumber(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return n.toString();
}

export function formatCurrency(n: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(n);
}

export function formatPercent(n: number, decimals = 1): string {
  return `${n.toFixed(decimals)}%`;
}

export function sentimentColor(score: number): string {
  if (score > 0.2) return "text-green-400";
  if (score < -0.2) return "text-red-400";
  return "text-yellow-400";
}

export function sentimentLabel(score: number): string {
  if (score > 0.5) return "Very Positive";
  if (score > 0.2) return "Positive";
  if (score < -0.5) return "Very Negative";
  if (score < -0.2) return "Negative";
  return "Neutral";
}

export function priorityColor(priority: string): string {
  switch (priority.toLowerCase()) {
    case "high": return "text-red-400 bg-red-400/10";
    case "medium": return "text-yellow-400 bg-yellow-400/10";
    case "low": return "text-green-400 bg-green-400/10";
    default: return "text-gray-400 bg-gray-400/10";
  }
}

export function scoreColor(score: number, max = 10): string {
  const ratio = score / max;
  if (ratio >= 0.7) return "text-green-400";
  if (ratio >= 0.4) return "text-yellow-400";
  return "text-red-400";
}

export function truncate(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength) + "...";
}

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("pie_token");
}

export function setToken(token: string): void {
  localStorage.setItem("pie_token", token);
}

export function removeToken(): void {
  localStorage.removeItem("pie_token");
}
