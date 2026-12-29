import { defineBackend } from '@aws-amplify/backend';
import { auth } from './auth/resource';
import { data } from './data/resource';
import { ingest } from './functions/ingest/resource';
import { alertCheck } from './functions/alert-check/resource';

// LogSift backend. Free tier services only: Cognito, AppSync with
// DynamoDB on demand, and two small Lambda functions. No custom
// domain and no paid add ons.
export const backend = defineBackend({
  auth,
  data,
  ingest,
  alertCheck,
});
