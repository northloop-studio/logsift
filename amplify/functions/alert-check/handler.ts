// Alert check logic, kept free of AWS imports so it can be unit tested
// locally. The deployed wrapper loads rules, searches and events from
// the data layer and passes them in. Written fresh for LogSift.
import { evaluateRule } from '../../../src/lib/alerts';
import type { AlertFiring, AlertRule, LogEvent, SavedSearch } from '../../../src/lib/types';

export interface AlertStore {
  saveFiring(firing: AlertFiring): Promise<void>;
}

export async function runAlertCheck(
  rules: AlertRule[],
  searchesById: Map<string, SavedSearch>,
  events: LogEvent[],
  now: number,
  store: AlertStore,
): Promise<AlertFiring[]> {
  const firings: AlertFiring[] = [];
  let counter = 0;
  for (const rule of rules) {
    const search = searchesById.get(rule.savedSearchId);
    if (!search) continue;
    const firing = evaluateRule(rule, search, events, now, () => 'firing-' + now + '-' + counter++);
    if (firing) {
      await store.saveFiring(firing);
      firings.push(firing);
    }
  }
  return firings;
}
