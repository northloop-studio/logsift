import { LEVELS, type Level, type LogEvent } from './types';
import { scrubFields, scrubText } from './scrub';

export const MAX_BATCH = 200;
export const MAX_MESSAGE_BYTES = 8 * 1024;

export interface RawEvent {
  timestamp?: unknown;
  level?: unknown;
  service?: unknown;
  message?: unknown;
  fields?: unknown;
}

export interface ValidationResult {
  accepted: LogEvent[];
  rejected: { index: number; reason: string }[];
}

function isLevel(value: unknown): value is Level {
  return typeof value === 'string' && (LEVELS as readonly string[]).includes(value);
}

export function validateBatch(
  projectId: string,
  raw: unknown,
  makeId: (index: number) => string,
): ValidationResult {
  const accepted: LogEvent[] = [];
  const rejected: { index: number; reason: string }[] = [];

  if (!Array.isArray(raw)) {
    return { accepted, rejected: [{ index: -1, reason: 'Body must be a JSON array of events.' }] };
  }
  if (raw.length > MAX_BATCH) {
    return {
      accepted,
      rejected: [{ index: -1, reason: `Batch is over the limit of ${MAX_BATCH} events.` }],
    };
  }

  raw.forEach((item, index) => {
    const event = item as RawEvent;
    if (!isLevel(event?.level)) {
      rejected.push({ index, reason: 'Missing or unknown level.' });
      return;
    }
    if (typeof event.message !== 'string' || event.message.trim() === '') {
      rejected.push({ index, reason: 'Missing message.' });
      return;
    }
    if (typeof event.timestamp !== 'string' || Number.isNaN(Date.parse(event.timestamp))) {
      rejected.push({ index, reason: 'Missing or invalid timestamp.' });
      return;
    }
    if (typeof event.service !== 'string' || event.service.trim() === '') {
      rejected.push({ index, reason: 'Missing service.' });
      return;
    }
    let message = scrubText(event.message);
    if (new TextEncoder().encode(message).length > MAX_MESSAGE_BYTES) {
      message = message.slice(0, MAX_MESSAGE_BYTES) + ' [cut]';
    }
    const fields =
      event.fields && typeof event.fields === 'object' && !Array.isArray(event.fields)
        ? scrubFields(event.fields as Record<string, string | number | boolean>)
        : {};
    accepted.push({
      id: makeId(index),
      projectId,
      timestamp: event.timestamp,
      level: event.level,
      service: event.service,
      message,
      fields,
    });
  });

  return { accepted, rejected };
}
