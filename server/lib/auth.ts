import { betterAuth } from 'better-auth/minimal';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { prisma } from './prisma';

export function authConfig() {
  const secret = process.env.BETTER_AUTH_SECRET?.trim();
  const clientId = process.env.GITHUB_CLIENT_ID?.trim();
  const clientSecret = process.env.GITHUB_CLIENT_SECRET?.trim();
  const baseURL = process.env.BETTER_AUTH_URL?.trim();
  if (!secret || secret.length < 32 || !clientId || !clientSecret || !baseURL || !URL.canParse(baseURL))
    return null;
  const url = new URL(baseURL);
  if (
    url.origin !== baseURL ||
    (url.protocol !== 'https:' &&
      !(url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname)))
  )
    return null;
  return { secret, baseURL, clientId, clientSecret };
}

function createAuth(config: NonNullable<ReturnType<typeof authConfig>>) {
  const { secret, baseURL, clientId, clientSecret } = config;
  return betterAuth({
    appName: 'Venn',
    onAPIError: { errorURL: baseURL + '/login' },
    baseURL,
    secret,
    database: prismaAdapter(prisma, { provider: 'sqlite', transaction: false }),
    user: {
      modelName: 'authUser',
      additionalFields: { githubLogin: { type: 'string', required: false } },
    },
    session: {
      modelName: 'authSession',
      expiresIn: 7 * 86400,
      disableSessionRefresh: true,
      cookieCache: { enabled: false },
    },
    account: { modelName: 'authAccount', accountLinking: { enabled: false }, updateAccountOnSignIn: false },
    verification: { modelName: 'authVerification' },
    socialProviders: {
      github: { clientId, clientSecret, mapProfileToUser: (profile) => ({ githubLogin: profile.login }) },
    },
    // Venn only needs the verified provider identity after the OAuth exchange.
    databaseHooks: {
      account: {
        create: {
          before: async (account) => ({
            data: { ...account, accessToken: null, refreshToken: null, idToken: null },
          }),
        },
      },
    },
    advanced: { cookiePrefix: 'venn', useSecureCookies: baseURL.startsWith('https:') },
    telemetry: { enabled: false },
  });
}
let instance: ReturnType<typeof createAuth> | undefined;
export function auth() {
  const config = authConfig();
  if (!config) throw createError({ statusCode: 503, message: 'GitHub sign-in is not configured.' });
  return (instance ??= createAuth(config));
}
