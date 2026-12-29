import type { AlertFiring, AlertRule, LogEvent, SavedSearch } from './types';
import { filterEvents } from './search';

// Counts events matching a saved search inside the rule window ending at
// `now`, and returns a firing when the count passes the threshold.
export function evaluateRule(
  rule: AlertRule,
  savedSearch: SavedSearch,
  events: LogEvent[],
  now: number,
  makeId: () => string,
): AlertFiring | null {
  if (!rule.active) return null;
  const windowEvents = events.filter(
    (e) => Date.parse(e.timestamp) >= now - rule.windowMinutes * 60 * 1000,
  );
  const matches = filterEvents(windowEvents, {
    ...savedSearch.filters,
    rangeHours: Math.max(1, Math.ceil(rule.windowMinutes / 60)),
    now,
  });
  if (matches.length < rule.threshold) return null;
  return {
    id: makeId(),
    ruleId: rule.id,
    firedAt: new Date(now).toISOString(),
    count: matches.length,
    windowMinutes: rule.windowMinutes,
  };
}
