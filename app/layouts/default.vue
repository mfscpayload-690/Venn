<template>
  <div
    class="min-h-screen bg-slate-950 text-slate-100 font-sans flex flex-col selection:bg-cyan-500 selection:text-slate-950"
  >
    <!-- Top Navigation Bar -->
    <header class="sticky top-0 z-50 backdrop-blur-md bg-slate-950/80 border-b border-slate-800/80">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        <!-- Logo & Brand -->
        <NuxtLink to="/" class="flex items-center space-x-3 group">
          <div
            class="w-9 h-9 rounded-xl bg-gradient-to-tr from-cyan-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-cyan-500/20 group-hover:scale-105 transition-transform duration-200"
          >
            <ShieldAlertIcon class="w-5 h-5 text-white" />
          </div>
          <div>
            <span
              class="font-extrabold text-xl tracking-tight text-white group-hover:text-cyan-400 transition-colors"
              >Venn</span
            >
            <span
              class="ml-1.5 text-xs px-2 py-0.5 rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 font-mono font-medium"
              >PVIP v1.0</span
            >
          </div>
        </NuxtLink>

        <!-- Navigation Links -->
        <nav class="hidden md:flex items-center space-x-1">
          <NuxtLink
            to="/"
            class="px-3.5 py-2 rounded-lg text-sm font-medium transition-all"
            :class="
              $route.path === '/'
                ? 'bg-slate-800 text-cyan-400 shadow-sm'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
            "
          >
            Dashboard
          </NuxtLink>
          <NuxtLink
            to="/vulnerabilities"
            class="px-3.5 py-2 rounded-lg text-sm font-medium transition-all"
            :class="
              $route.path.startsWith('/vulnerabilities')
                ? 'bg-slate-800 text-cyan-400 shadow-sm'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
            "
          >
            Vulnerabilities
          </NuxtLink>
          <NuxtLink
            to="/watchlists"
            class="px-3.5 py-2 rounded-lg text-sm font-medium transition-all"
            :class="
              $route.path.startsWith('/watchlists')
                ? 'bg-slate-800 text-cyan-400 shadow-sm'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
            "
          >
            Watchlists
          </NuxtLink>
          <NuxtLink
            to="/alerts"
            class="px-3.5 py-2 rounded-lg text-sm font-medium transition-all"
            :class="
              $route.path.startsWith('/alerts')
                ? 'bg-slate-800 text-cyan-400 shadow-sm'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
            "
          >
            Alerts Hub
          </NuxtLink>
        </nav>

        <!-- User Profile & System Status -->
        <div class="flex items-center space-x-4">
          <div class="text-xs font-mono text-slate-300" role="status">
            <template v-if="health && 'feeds' in health && !healthError">
              <div
                v-for="feed in health.feeds"
                :key="feed.source"
                :class="feed.status === 'recent' ? 'text-emerald-400' : 'text-amber-400'"
              >
                {{ feed.source === 'nvd' ? 'NVD' : 'KEV' }} {{ feed.status }}
              </div>
            </template>
            <span v-else>Feed status unavailable</span>
          </div>

          <div v-if="identity.user" class="flex items-center gap-3 pl-3 border-l border-slate-800">
            <img
              v-if="identity.user.image"
              :src="identity.user.image"
              alt=""
              referrerpolicy="no-referrer"
              class="w-8 h-8 rounded-full border border-cyan-500/30"
            />
            <NuxtLink
              to="/settings"
              class="max-w-32 truncate text-sm hover:text-cyan-300"
              aria-label="Account settings"
              >@{{ identity.user.login }}</NuxtLink
            >
            <button class="text-xs text-cyan-300 hover:underline" @click="logout">Sign out</button>
            <span v-if="logoutFailed" role="alert" class="text-xs text-red-300"
              >Sign-out failed. Try again.</span
            >
          </div>
        </div>
      </div>
    </header>

    <!-- Main Content Container -->
    <main class="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <slot />
    </main>

    <!-- Footer -->
    <footer class="border-t border-slate-800/80 bg-slate-950/60 py-6">
      <div
        class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500"
      >
        <div>
          <span>Project Venn — Personal Vulnerability Intelligence Platform</span>
        </div>
        <div class="flex items-center space-x-4 font-mono">
          <span>NVD v2.0 REST API</span>
          <span>•</span>
          <span>CISA KEV Catalog</span>
          <span>•</span>
          <span>Contextual Risk Engine</span>
        </div>
      </div>
    </footer>
  </div>
</template>

<script setup lang="ts">
import { ShieldAlert as ShieldAlertIcon } from '@lucide/vue';

const identity = useIdentity();
const logoutFailed = ref(false);
async function logout() {
  try {
    await signOut();
  } catch {
    logoutFailed.value = true;
  }
}
async function checkSession() {
  try {
    const me = await $fetch('/api/me');
    if (me.user?.id !== identity.value.user?.id) window.location.reload();
  } catch {
    window.location.replace('/login');
  }
}
onMounted(() => window.addEventListener('focus', checkSession));
onUnmounted(() => window.removeEventListener('focus', checkSession));
const { data: health, error: healthError, refresh } = await useFetch('/api/health');
let timer: ReturnType<typeof setInterval>;
onMounted(() => {
  timer = setInterval(() => refresh(), 5 * 60 * 1000);
});
onUnmounted(() => clearInterval(timer));
</script>
