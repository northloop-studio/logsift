import { type ClientSchema, a, defineData } from '@aws-amplify/backend';

// Data model for LogSift. Every query is scoped to one project.
// DynamoDB on demand only, no provisioned capacity.
const schema = a.schema({
  Project: a
    .model({
      name: a.string().required(),
      isDemo: a.boolean().default(false),
      owner: a.string(),
    })
    .authorization((allow) => [allow.owner()]),

  ApiKey: a
    .model({
      projectId: a.id().required(),
      keyHash: a.string().required(),
      prefix: a.string().required(),
      revoked: a.boolean().default(false),
    })
    .authorization((allow) => [allow.owner()]),

  LogEvent: a
    .model({
      projectId: a.id().required(),
      timestamp: a.datetime().required(),
      level: a.enum(['debug', 'info', 'warn', 'error', 'fatal']),
      service: a.string().required(),
      message: a.string().required(),
      fieldsJson: a.string(),
    })
    .secondaryIndexes((index) => [index('projectId').sortKeys(['timestamp'])])
    // Owner only. Log lines are private project data, so there is no
    // public API key access on this model.
    .authorization((allow) => [allow.owner()]),

  SavedSearch: a
    .model({
      projectId: a.id().required(),
      name: a.string().required(),
      rangeHours: a.integer().required(),
      level: a.string().required(),
      service: a.string().required(),
      text: a.string(),
    })
    .authorization((allow) => [allow.owner()]),

  AlertRule: a
    .model({
      projectId: a.id().required(),
      savedSearchId: a.id().required(),
      name: a.string().required(),
      threshold: a.integer().required(),
      windowMinutes: a.integer().required(),
      active: a.boolean().default(true),
    })
    .authorization((allow) => [allow.owner()]),

  AlertFiring: a
    .model({
      ruleId: a.id().required(),
      firedAt: a.datetime().required(),
      count: a.integer().required(),
      windowMinutes: a.integer().required(),
    })
    .authorization((allow) => [allow.owner()]),

  WaitlistEntry: a
    .model({
      email: a.email().required(),
    })
    .authorization((allow) => [allow.publicApiKey().to(['create']), allow.owner()]),
});

export type Schema = ClientSchema<typeof schema>;

export const data = defineData({
  schema,
  authorizationModes: {
    defaultAuthorizationMode: 'userPool',
    apiKeyAuthorizationMode: { expiresInDays: 30 },
  },
});
