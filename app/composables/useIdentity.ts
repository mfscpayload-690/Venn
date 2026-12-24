type Identity = { id: string; name: string; login: string; image: string | null };
export function useIdentity() {
  return useState<{ configured: boolean; user: Identity | null; failed?: boolean }>('identity', () => ({
    configured: false,
    user: null,
  }));
}

export async function signOut() {
  await $fetch('/api/auth/sign-out', { method: 'POST', body: {} });
  window.location.replace('/login');
}
