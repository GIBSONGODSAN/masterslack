export type SeverityLevel = 'P1' | 'P2' | 'P3' | 'P4';

export interface ExtractedEntities {
  service: string;
  environment: string;
  metric?: string;
  error_code?: string;
  raw_timestamp: string;
}

export interface AlertEvaluation {
  alert_id: string;
  channel_id: string;
  channel_name: string;
  domain: string;
  is_actionable: boolean;
  severity: SeverityLevel;
  incident_summary: string;
  extracted_entities: ExtractedEntities;
  recommended_actions: string[];
  confidence_score: number;
  confluence_reference_urls: string[];
  raw_text: string;
}

export interface ConsolidatedIncident {
  incident_id: string;
  title: string;
  root_cause_domain: string;
  root_service: string;
  max_severity: SeverityLevel;
  affected_channels: string[];
  correlated_alert_ids: string[];
  synthesized_summary: string;
  combined_remediation_steps: string[];
  confluence_links: string[];
  timestamp: string;
}

export interface RunbookPage {
  page_id: string;
  title: string;
  space_key: string;
  url: string;
  excerpt: string;
  content: string;
  score: number;
}

export interface CacheStats {
  size: number;
  maxsize: number;
  hits: number;
  misses: number;
  ttl_seconds: number;
}

export interface SystemLog {
  id: string;
  timestamp: string;
  level: 'INFO' | 'WARN' | 'ERROR' | 'DEBUG';
  agent: string;
  message: string;
  details?: Record<string, any>;
}

export interface AlertPreset {
  id: string;
  name: string;
  channel: string;
  domain: string;
  description: string;
  rawText: string;
  isCascadingScenario?: boolean;
  cascadingAlerts?: Array<{ channel: string; domain: string; text: string }>;
}
