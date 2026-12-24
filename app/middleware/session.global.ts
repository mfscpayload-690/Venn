export default defineNuxtRouteMiddleware(async (to) => {
  if (import.meta.server) useResponseHeader('Cache-Control').value = 'private, no-store';
  const state = useIdentity();
  const previous = state.value.user?.id;
  try {
    const me = await useRequestFetch()('/api/me');
    state.value = me;
  } catch {
    state.value = { configured: true, user: null, failed: true };
  }
  if (import.meta.client && previous && previous !== state.value.user?.id) {
    return navigateTo(state.value.user ? '/' : '/login', { external: true, replace: true });
  }
  if (!state.value.user && to.path !== '/login') return navigateTo('/login', { replace: true });
  if (state.value.user && to.path === '/login') return navigateTo('/', { replace: true });
});
