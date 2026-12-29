import { defineFunction } from '@aws-amplify/backend';

// Ingest endpoint handler. Checks the project key, scrubs and validates
// each event, then writes accepted events. Wired to an API route when
// the backend is deployed. Limits live in the handler: 200 events per
// batch and 1 MB per request.
export const ingest = defineFunction({
  name: 'logsift-ingest',
  entry: './handler.ts',
  timeoutSeconds: 30,
  memoryMB: 256,
});
