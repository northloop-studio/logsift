import type { LogEvent, SearchFilters } from './types';

export function filterEvents(events: LogEvent[], filters: SearchFilters): LogEvent[] {
  const from = filters.now - filters.rangeHours * 60 * 60 * 1000;
  const text = filters.text.trim().toLowerCase();
  return events
    .filter((e) => Date.parse(e.timestamp) >= from && Date.parse(e.timestamp) <= filters.now)
    .filter((e) => filters.level === 'all' || e.level === filters.level)
    .filter((e) => filters.service === 'all' || e.service === filters.service)
    .filter((e) => text === '' || e.message.toLowerCase().includes(text))
    .sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp));
}

export interface Overview {
  total: number;
  errorCount: number;
  errorRate: number; // 0 to 100, one decimal
  perHour: { hour: string; count: number }[];
  topErrors: { message: string; count: number; firstSeen: string; lastSeen: string }[];
  byService: { service: string; count: number }[];
}

export function buildOverview(events: LogEvent[]): Overview {
  const total = events.length;
  const errors = events.filter((e) => e.level === 'error' || e.level === 'fatal');
  const errorRate = total === 0 ? 0 : Math.round((errors.length / total) * 1000) / 10;

  const hourMap = new Map<string, number>();
  for (const e of events) {
    const hour = e.timestamp.slice(0, 13) + ':00';
    hourMap.set(hour, (hourMap.get(hour) ?? 0) + 1);
  }
  const perHour = Array.from(hourMap.entries())
    .map(([hour, count]) => ({ hour, count }))
    .sort((a, b) => a.hour.localeCompare(b.hour));

  const errorMap = new Map<string, { count: number; firstSeen: string; lastSeen: string }>();
  for (const e of errors) {
    const row = errorMap.get(e.message);
    if (!row) {
      errorMap.set(e.message, { count: 1, firstSeen: e.timestamp, lastSeen: e.timestamp });
    } else {
      row.count += 1;
      if (e.timestamp < row.firstSeen) row.firstSeen = e.timestamp;
      if (e.timestamp > row.lastSeen) row.lastSeen = e.timestamp;
    }
  }
  const topErrors = Array.from(errorMap.entries())
    .map(([message, row]) => ({ message, ...row }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  const serviceMap = new Map<string, number>();
  for (const e of events) serviceMap.set(e.service, (serviceMap.get(e.service) ?? 0) + 1);
  const byService = Array.from(serviceMap.entries())
    .map(([service, count]) => ({ service, count }))
    .sort((a, b) => b.count - a.count);

  return { total, errorCount: errors.length, errorRate, perHour, topErrors, byService };
}
