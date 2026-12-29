import type { LogEvent } from '../lib/types';

// Fresh synthetic demo data for a fictional shop app. Services are web,
// api, jobs and mail. No real names, emails, customers or data.
// Deterministic generator so tests and the demo always agree.
const SERVICES = ['web', 'api', 'jobs', 'mail'] as const;

const INFO_MESSAGES: Record<string, string[]> = {
  web: ['GET /products 200', 'GET /cart 200', 'POST /checkout 200', 'GET / 200'],
  api: ['request completed in 42ms', 'cache hit for product list', 'token refreshed'],
  jobs: ['job nightly-report started', 'job image-resize finished', 'queue depth normal'],
  mail: ['receipt sent', 'password reset mail sent', 'weekly digest queued'],
};

function seededRandom(seed: number) {
  let state = seed;
  return () => {
    state = (state * 1103515245 + 12345) % 2147483648;
    return state / 2147483648;
  };
}

export const DEMO_PROJECT_ID = 'demo-project';

export function generateDemoLogs(now: number, count = 2000): LogEvent[] {
  const rand = seededRandom(20261224);
  const events: LogEvent[] = [];
  for (let i = 0; i < count; i++) {
    const service = SERVICES[Math.floor(rand() * SERVICES.length)];
    const ageMs = Math.floor(rand() * 7 * 24 * 60 * 60 * 1000);
    const ts = new Date(now - ageMs);
    const roll = rand();
    let level: LogEvent['level'] = 'info';
    let message = INFO_MESSAGES[service][Math.floor(rand() * INFO_MESSAGES[service].length)];
    if (roll > 0.97) {
      level = 'warn';
      message = service === 'api' ? 'slow query on orders table' : 'request slower than usual';
    } else if (roll > 0.99) {
      level = 'error';
      message = 'request failed with a 500 response';
    }
    events.push({
      id: 'demo-' + i,
      projectId: DEMO_PROJECT_ID,
      timestamp: ts.toISOString(),
      level,
      service,
      message,
      fields: { durationMs: Math.floor(rand() * 400) + 5, status: level === 'error' ? 500 : 200 },
    });
  }

  // Pattern one: a burst of database write timeouts in api, last 24 hours.
  for (let i = 0; i < 48; i++) {
    const ts = new Date(now - Math.floor(rand() * 20 * 60 * 60 * 1000));
    events.push({
      id: 'demo-burst-' + i,
      projectId: DEMO_PROJECT_ID,
      timestamp: ts.toISOString(),
      level: 'error',
      service: 'api',
      message: 'database write timeout on orders table',
      fields: { durationMs: 5000, status: 500, table: 'orders' },
    });
  }
  // Pattern two: slow product search requests in web, last 24 hours.
  for (let i = 0; i < 22; i++) {
    const ts = new Date(now - Math.floor(rand() * 22 * 60 * 60 * 1000));
    events.push({
      id: 'demo-slow-' + i,
      projectId: DEMO_PROJECT_ID,
      timestamp: ts.toISOString(),
      level: 'warn',
      service: 'web',
      message: 'slow search request over 2 seconds',
      fields: { durationMs: 2100 + Math.floor(rand() * 900), status: 200 },
    });
  }
  // Pattern three: a small tail of late mail deliveries.
  for (let i = 0; i < 9; i++) {
    const ts = new Date(now - Math.floor(rand() * 6 * 24 * 60 * 60 * 1000));
    events.push({
      id: 'demo-mail-' + i,
      projectId: DEMO_PROJECT_ID,
      timestamp: ts.toISOString(),
      level: 'warn',
      service: 'mail',
      message: 'mail delivery delayed by provider',
      fields: { durationMs: 60000, status: 202 },
    });
  }
  return events;
}
