export interface User {
  id: string;
  name: string;
  email: string;
  created_at: string;
}

export interface AuthToken {
  access_token: string;
  token_type: string;
  user: User;
}

export interface Project {
  id: string;
  name: string;
  description?: string;
  created_at: string;
  feedback_count: number;
  cluster_count: number;
}

export interface FeedbackEntry {
  id: string;
  project_id: string;
  source_type: string;
  raw_text: string;
  cleaned_text?: string;
  sentiment_score?: number;
  metadata?: Record<string, unknown>;
  created_at: string;
}

export interface Cluster {
  id: string;
  project_id: string;
  cluster_label?: string;
  frequency: number;
  avg_sentiment: number;
  impact_score: number;
  keywords?: string[];
  created_at: string;
}

export interface Feature {
  id: string;
  cluster_id: string;
  title?: string;
  rice_score: number;
  ice_score: number;
  reach: number;
  impact: number;
  confidence: number;
  effort: number;
  ease: number;
  priority_rank?: number;
  prd_json?: PRD;
  ai_analysis?: AIAnalysis;
  created_at: string;
}

export interface AIAnalysis {
  problem_statement: string;
  affected_persona: string;
  root_cause: string;
  proposed_solution: string;
  technical_considerations: string[];
  api_design: string[];
  db_changes: string[];
  edge_cases: string[];
  acceptance_criteria: string[];
  success_metrics: string[];
}

export interface PRD {
  title: string;
  overview: string;
  background: string;
  problem: string;
  goals: string[];
  non_goals: string[];
  requirements: string[];
  technical_considerations: string[];
  metrics: string[];
  rollout_plan: string;
  risks: string[];
}

export interface Ticket {
  id: string;
  feature_id: string;
  ticket_type: "epic" | "story" | "task" | "subtask";
  title: string;
  description?: string;
  acceptance_criteria: string[];
  story_points: number;
  priority: string;
  status: string;
  qa_checklist: string[];
  parent_id?: string;
  created_at: string;
}

export interface SimulationResult {
  revenue_lift_percent: number;
  retention_increase_percent: number;
  mau_delta: number;
  projected_revenue: number;
  current_revenue: number;
  confidence_interval: {
    revenue_low: number;
    revenue_high: number;
    retention_low: number;
    retention_high: number;
  };
  assumptions: string[];
}

export interface SentimentDistribution {
  distribution: { positive: number; neutral: number; negative: number };
  avg_sentiment: number;
  total_scored: number;
  scores: number[];
}

export interface AnalysisResponse {
  project_id: string;
  feedback_count: number;
  cluster_count: number;
  feature_count: number;
  status: string;
  message: string;
}
