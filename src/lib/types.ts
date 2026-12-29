export const LEVELS = ['debug', 'info', 'warn', 'error', 'fatal'] as const;
export type Level = (typeof LEVELS)[number];

export interface LogEvent {
  id: string;
  projectId: string;
  timestamp: string; // ISO 8601
  level: Level;
  service: string;
  message: string;
  fields: Record<string, string | number | boolean>;
}

export interface SearchFilters {
  rangeHours: number; // 1, 24, or 168 (7 days)
  level: Level | 'all';
  service: string | 'all';
  text: string;
  now: number; // epoch ms, injected so filtering is testable
}

export interface SavedSearch {
  id: string;
  projectId: string;
  name: string;
  filters: Omit<SearchFilters, 'now'>;
}

export interface AlertRule {
  id: string;
  projectId: string;
  name: string;
  savedSearchId: string;
  threshold: number;
  windowMinutes: number;
  active: boolean;
}

export interface AlertFiring {
  id: string;
  ruleId: string;
  firedAt: string;
  count: number;
  windowMinutes: number;
}
