import { auth, authConfig } from './auth';
import { prisma } from './prisma';

type Event = Parameters<typeof toWebRequest>[0];

export function checkOrigin(event: Event) {
  if (getMethod(event) !== 'GET' && getHeader(event, 'origin') !== authConfig()?.baseURL)
    throw createError({ statusCode: 403, message: 'Invalid request origin' });
}

export async function currentOwner(event: Event) {
  setHeader(event, 'Cache-Control', 'private, no-store');
  if (!authConfig()) return null;
  const headers = new Headers({ cookie: getHeader(event, 'cookie') ?? '' });
  const session = await auth().api.getSession({
    headers,
    query: { disableCookieCache: true, disableRefresh: true },
  });
  if (!session) return null;
  const identity = session.user;
  const account = await prisma.authAccount.findFirst({
    where: { userId: identity.id, providerId: 'github' },
    select: { accountId: true },
  });
  if (!account || !identity.emailVerified || !/^\d+$/.test(account.accountId))
    throw createError({ statusCode: 403, message: 'A verified GitHub email and account are required.' });
  const where = { authUserId: identity.id };
  let user = await prisma.user.findUnique({ where });
  // Never take ownership of a legacy profile by matching an email or handle.
  if (!user) {
    try {
      user = await prisma.user.create({
        data: {
          ...where,
          email: identity.email,
          githubId: account.accountId,
          githubLogin: identity.githubLogin || identity.name,
          name: identity.name,
          githubAvatar: identity.image,
        },
      });
    } catch (error) {
      if (!(error instanceof Error && 'code' in error && error.code === 'P2002')) throw error;
      user = await prisma.user.findUnique({ where });
    }
  }
  if (!user || user.githubId !== account.accountId)
    throw createError({ statusCode: 403, message: 'Account requires manual reconciliation.' });
  return {
    id: user.id,
    login: identity.githubLogin || user.githubLogin,
    name: identity.name,
    image: identity.image?.startsWith('https://avatars.githubusercontent.com/') ? identity.image : null,
  };
}
export async function requireOwner(event: Event) {
  const user = await currentOwner(event);
  if (!user) throw createError({ statusCode: 401, message: 'Sign in required' });
  checkOrigin(event);
  return user;
}
