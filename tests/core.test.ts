import { describe, expect, it } from 'vitest';
import { scrubText, SCRUB_MARKER } from '../src/lib/scrub';
import { validateBatch, MAX_BATCH } from '../src/lib/validate';
import { filterEvents, buildOverview } from '../src/lib/search';
import { evaluateRule } from '../src/lib/alerts';
import { generateDemoLogs, DEMO_PROJECT_ID } from '../src/data/demoLogs';
import { handleIngest } from '../amplify/functions/ingest/handler';
import { runAlertCheck } from '../amplify/functions/alert-check/handler';
import { sha256Hex } from '../src/lib/keys';
import type { AlertRule, LogEvent, SavedSearch } from '../src/lib/types';

const NOW = Date.parse('2026-12-24T12:00:00Z');
const makeId = (i: number) => 't-' + i;

function ev(partial: Partial<LogEvent>): LogEvent {
  return {
    id: 'x',
    projectId: 'p1',
    timestamp: new Date(NOW - 60_000).toISOString(),
    level: 'info',
    service: 'api',
    message: 'ok',
    fields: {},
    ...partial,
  };
}

describe('scrub', () => {
  it('replaces a bearer token', () => {
    expect(scrubText('call failed with Bearer abcdefgh12345678 attached')).toContain(SCRUB_MARKER);
  });
  it('replaces a password value in a URL', () => {
    const out = scrubText('GET https://example.invalid/x?password=hunter2 500');
    expect(out).not.toContain('hunter2');
    expect(out).toContain(SCRUB_MARKER);
  });
  it('leaves plain text alone', () => {
    expect(scrubText('database write timeout on orders table')).toBe(
      'database write timeout on orders table',
    );
  });
});

describe('validateBatch', () => {
  it('accepts a good event and rejects a bad level', () => {
    const result = validateBatch(
      'p1',
      [
        { timestamp: new Date(NOW).toISOString(), level: 'error', service: 'api', message: 'boom', fields: { status: 500 } },
        { timestamp: new Date(NOW).toISOString(), level: 'nope', service: 'api', message: 'boom' },
        { timestamp: new Date(NOW).toISOString(), level: 'info', service: 'api', message: '' },
      ],
      makeId,
    );
    expect(result.accepted).toHaveLength(1);
    expect(result.rejected).toHaveLength(2);
  });
  it('rejects a batch over the limit', () => {
    const big = Array.from({ length: MAX_BATCH + 1 }, () => ({
      timestamp: new Date(NOW).toISOString(), level: 'info', service: 'api', message: 'x',
    }));
    expect(validateBatch('p1', big, makeId).accepted).toHaveLength(0);
  });
  it('scrubs secrets inside accepted events', () => {
    const result = validateBatch(
      'p1',
      [{ timestamp: new Date(NOW).toISOString(), level: 'info', service: 'api', message: 'used Bearer abcdefgh12345678 here' }],
      makeId,
    );
    expect(result.accepted[0].message).not.toContain('abcdefgh12345678');
  });
});

describe('search and overview', () => {
  const events = [
    ev({ id: '1', level: 'error', message: 'database write timeout on orders table' }),
    ev({ id: '2', level: 'info', message: 'request completed', service: 'web' }),
    ev({ id: '3', level: 'error', message: 'database write timeout on orders table', timestamp: new Date(NOW - 30_000).toISOString() }),
    ev({ id: '4', level: 'info', message: 'old line', timestamp: new Date(NOW - 48 * 3600_000).toISOString() }),
  ];
  it('filters by level, service, text and range', () => {
    const out = filterEvents(events, { rangeHours: 24, level: 'error', service: 'all', text: 'timeout', now: NOW });
    expect(out.map((e) => e.id)).toEqual(['3', '1']);
  });
  it('overview counts match the filtered set', () => {
    const overview = buildOverview(filterEvents(events, { rangeHours: 24, level: 'all', service: 'all', text: '', now: NOW }));
    expect(overview.total).toBe(3);
    expect(overview.errorCount).toBe(2);
    expect(overview.errorRate).toBe(66.7);
    expect(overview.topErrors[0]).toMatchObject({ message: 'database write timeout on orders table', count: 2 });
  });
});

describe('demo data', () => {
  it('contains the timeout burst in the last 24 hours', () => {
    const events = generateDemoLogs(NOW);
    expect(events.length).toBeGreaterThan(1900);
    const burst = filterEvents(events, { rangeHours: 24, level: 'error', service: 'api', text: 'timeout', now: NOW });
    expect(burst.length).toBe(48);
    expect(events.every((e) => e.projectId === DEMO_PROJECT_ID)).toBe(true);
  });
});

describe('alerts', () => {
  const search: SavedSearch = {
    id: 's1', projectId: 'p1', name: 'API errors',
    filters: { rangeHours: 24, level: 'error', service: 'api', text: 'timeout' },
  };
  const rule: AlertRule = {
    id: 'r1', projectId: 'p1', name: 'API error rule', savedSearchId: 's1',
    threshold: 2, windowMinutes: 60, active: true,
  };
  const events = [
    ev({ id: '1', level: 'error', message: 'database write timeout on orders table' }),
    ev({ id: '2', level: 'error', message: 'database write timeout on orders table' }),
  ];
  it('fires when the count passes the threshold', () => {
    const firing = evaluateRule(rule, search, events, NOW, () => 'f1');
    expect(firing).toMatchObject({ count: 2, ruleId: 'r1' });
  });
  it('does not fire for an inactive rule', () => {
    expect(evaluateRule({ ...rule, active: false }, search, events, NOW, () => 'f1')).toBeNull();
  });
  it('runAlertCheck writes firings through the store', async () => {
    const saved: string[] = [];
    const firings = await runAlertCheck([rule], new Map([['s1', search]]), events, NOW, {
      saveFiring: async (f) => { saved.push(f.id); },
    });
    expect(firings).toHaveLength(1);
    expect(saved).toHaveLength(1);
  });
});

describe('ingest handler', () => {
  it('rejects a bad key, accepts a good key, and scrubs on the way in', async () => {
    const key = 'ls_testkey123456';
    const hash = await sha256Hex(key);
    const savedEvents: LogEvent[] = [];
    const store = {
      findKeyByPrefix: async (prefix: string) =>
        prefix === key.slice(0, 8) ? { projectId: 'p1', keyHash: hash, revoked: false } : null,
      saveEvents: async (events: LogEvent[]) => { savedEvents.push(...events); },
    };
    const bad = await handleIngest({ authorization: 'Bearer ls_wrongkey9999', body: '[]' }, store);
    expect(bad.status).toBe(401);

    const good = await handleIngest(
      {
        authorization: 'Bearer ' + key,
        body: JSON.stringify([
          { timestamp: new Date(NOW).toISOString(), level: 'error', service: 'api', message: 'timeout with Bearer abcdefgh12345678', fields: {} },
        ]),
      },
      store,
    );
    expect(good.status).toBe(200);
    expect(savedEvents).toHaveLength(1);
    expect(savedEvents[0].message).not.toContain('abcdefgh12345678');
  });
});
