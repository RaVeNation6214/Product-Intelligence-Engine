import axios from "axios";
import { getToken, removeToken } from "./utils";
import type {
  AuthToken, Project, FeedbackEntry, Cluster, Feature,
  Ticket, SimulationResult, SentimentDistribution, AnalysisResponse,
} from "./types";

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

const api = axios.create({
  baseURL: BASE_URL,
  timeout: 120_000,
});

// ─── Request interceptor: attach JWT ────────────────
api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// ─── Response interceptor: handle 401 ───────────────
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      removeToken();
      if (typeof window !== "undefined") {
        window.location.href = "/login";
      }
    }
    return Promise.reject(error);
  }
);

// ─────────────────────────────────────────────────────
// AUTH
// ─────────────────────────────────────────────────────
export const auth = {
  register: (name: string, email: string, password: string) =>
    api.post<AuthToken>("/api/auth/register", { name, email, password }).then((r) => r.data),

  login: (email: string, password: string) =>
    api.post<AuthToken>("/api/auth/login", { email, password }).then((r) => r.data),

  me: () => api.get("/api/auth/me").then((r) => r.data),
};

// ─────────────────────────────────────────────────────
// PROJECTS
// ─────────────────────────────────────────────────────
export const projects = {
  list: () => api.get<Project[]>("/api/projects/").then((r) => r.data),

  create: (name: string, description?: string) =>
    api.post<Project>("/api/projects/", { name, description }).then((r) => r.data),

  get: (id: string) => api.get<Project>(`/api/projects/${id}`).then((r) => r.data),

  update: (id: string, data: Partial<Project>) =>
    api.put<Project>(`/api/projects/${id}`, data).then((r) => r.data),

  delete: (id: string) => api.delete(`/api/projects/${id}`).then((r) => r.data),
};

// ─────────────────────────────────────────────────────
// FEEDBACK
// ─────────────────────────────────────────────────────
export const feedback = {
  upload: (projectId: string, file: File, sourceType = "transcript") => {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("source_type", sourceType);
    return api.post<FeedbackEntry[]>(
      `/api/feedback/upload/${projectId}`,
      formData,
      { headers: { "Content-Type": "multipart/form-data" } }
    ).then((r) => r.data);
  },

  list: (projectId: string, skip = 0, limit = 100) =>
    api.get<FeedbackEntry[]>(`/api/feedback/${projectId}`, {
      params: { skip, limit },
    }).then((r) => r.data),

  delete: (feedbackId: string) =>
    api.delete(`/api/feedback/${feedbackId}`).then((r) => r.data),
};

// ─────────────────────────────────────────────────────
// ANALYSIS
// ─────────────────────────────────────────────────────
export const analysis = {
  runSync: (projectId: string) =>
    api.post<AnalysisResponse>(`/api/analysis/run-sync/${projectId}`).then((r) => r.data),

  runAsync: (projectId: string) =>
    api.post<AnalysisResponse>(`/api/analysis/run/${projectId}`).then((r) => r.data),

  status: (projectId: string) =>
    api.get(`/api/analysis/status/${projectId}`).then((r) => r.data),

  clusters: (projectId: string) =>
    api.get<Cluster[]>(`/api/analysis/clusters/${projectId}`).then((r) => r.data),

  sentiment: (projectId: string) =>
    api.get<SentimentDistribution>(`/api/analysis/sentiment/${projectId}`).then((r) => r.data),
};

// ─────────────────────────────────────────────────────
// FEATURES
// ─────────────────────────────────────────────────────
export const features = {
  list: (projectId: string) =>
    api.get<Feature[]>(`/api/features/${projectId}`).then((r) => r.data),

  get: (featureId: string) =>
    api.get<Feature>(`/api/features/detail/${featureId}`).then((r) => r.data),

  update: (featureId: string, data: Partial<Feature>) =>
    api.put<Feature>(`/api/features/detail/${featureId}`, data).then((r) => r.data),

  generatePRD: (featureId: string) =>
    api.post<Feature>(`/api/features/generate-prd/${featureId}`).then((r) => r.data),

  exportPRDMarkdown: (featureId: string) =>
    api.get<string>(`/api/features/export-prd/${featureId}/markdown`).then((r) => r.data),

  recalculate: (projectId: string, weights: {
    reach_weight: number;
    impact_weight: number;
    confidence_weight: number;
    effort_weight: number;
  }) =>
    api.post(`/api/features/recalculate/${projectId}`, weights).then((r) => r.data),
};

// ─────────────────────────────────────────────────────
// TICKETS
// ─────────────────────────────────────────────────────
export const tickets = {
  generate: (featureId: string) =>
    api.post<Ticket[]>(`/api/tickets/generate/${featureId}`).then((r) => r.data),

  list: (featureId: string) =>
    api.get<Ticket[]>(`/api/tickets/${featureId}`).then((r) => r.data),

  projectTickets: (projectId: string) =>
    api.get<Ticket[]>(`/api/tickets/project/${projectId}`).then((r) => r.data),

  update: (ticketId: string, data: Partial<Ticket>) =>
    api.put<Ticket>(`/api/tickets/${ticketId}`, data).then((r) => r.data),

  exportCSV: (featureId: string) =>
    api.get<string>(`/api/tickets/export/${featureId}/csv`).then((r) => r.data),
};

// ─────────────────────────────────────────────────────
// SIMULATION
// ─────────────────────────────────────────────────────
export const simulation = {
  run: (data: {
    project_id: string;
    current_conversion_rate: number;
    current_retention_rate: number;
    active_users: number;
    feature_adoption_percent: number;
    avg_revenue_per_user: number;
  }) => api.post<SimulationResult>("/api/simulation/run", data).then((r) => r.data),

  sensitivity: (data: {
    project_id: string;
    current_conversion_rate: number;
    current_retention_rate: number;
    active_users: number;
    feature_adoption_percent: number;
    avg_revenue_per_user: number;
  }) => api.post("/api/simulation/sensitivity", data).then((r) => r.data),
};

export default api;
