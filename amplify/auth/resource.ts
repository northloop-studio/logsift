import { defineAuth } from '@aws-amplify/backend';

// Email and password sign in only. Free tier.
export const auth = defineAuth({
  loginWith: {
    email: true,
  },
});
