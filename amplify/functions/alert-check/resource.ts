import { defineFunction } from '@aws-amplify/backend';

// Scheduled alert check. Runs every five minutes when deployed, counts
// events for each active rule, and writes a firing when a rule passes
// its threshold.
export const alertCheck = defineFunction({
  name: 'logsift-alert-check',
  entry: './handler.ts',
  timeoutSeconds: 60,
  memoryMB: 256,
  schedule: 'every 5m',
});
