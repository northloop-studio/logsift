// Ingest handler logic, kept free of AWS imports so it can be unit
// tested locally. The deployed wrapper passes a store backed by the
// data layer. Written fresh for LogSift.
import { validateBatch } from '../../../src/lib/validate';
import { keyMatches } from '../../../src/lib/keys';
import type { LogEvent } from '../../../src/lib/types';

export interface ProjectKeyRecord {
  projectId: string;
  keyHash: string;
  revoked: boolean;
}

export interface IngestStore {
  findKeyByPrefix(prefix: string): Promise<ProjectKeyRecord | null>;
  saveEvents(events: LogEvent[]): Promise<void>;
}

export interface IngestRequest {
  authorization: string | undefined;
  body: string;
}

export interface IngestResponse {
  status: number;
  body: string;
}

const MAX_BODY_BYTES = 1024 * 1024;

export async function handleIngest(
  req: IngestRequest,
  store: IngestStore,
): Promise<IngestResponse> {
  if (!req.authorization || !req.authorization.startsWith('Bearer ')) {
    return { status: 401, body: JSON.stringify({ error: 'Missing project key.' }) };
  }
  if (new TextEncoder().encode(req.body).length > MAX_BODY_BYTES) {
    return { status: 413, body: JSON.stringify({ error: 'Request is over the 1 MB limit.' }) };
  }
  const presented = req.authorization.slice('Bearer '.length).trim();
  const record = await store.findKeyByPrefix(presented.slice(0, 8));
  if (!record || record.revoked || !(await keyMatches(presented, record.keyHash))) {
    return { status: 401, body: JSON.stringify({ error: 'Unknown or revoked project key.' }) };
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(req.body);
  } catch {
    return { status: 400, body: JSON.stringify({ error: 'Body must be valid JSON.' }) };
  }
  const result = validateBatch(record.projectId, parsed, (i) => 'evt-' + Date.now() + '-' + i);
  await store.saveEvents(result.accepted);
  return {
    status: 200,
    body: JSON.stringify({
      accepted: result.accepted.length,
      rejected: result.rejected,
    }),
  };
}
