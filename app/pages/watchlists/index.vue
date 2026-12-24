<template>
  <div class="space-y-6">
    <!-- Header -->
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <h1 class="text-2xl font-bold text-white tracking-tight">Monitored Stack Watchlists</h1>
        <p class="text-xs text-slate-400">
          Define technology components to automatically match against incoming threat intelligence feeds.
        </p>
      </div>
      <NuxtLink
        to="/watchlists/create"
        class="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 text-white text-xs font-semibold shadow-lg shadow-cyan-500/25 transition-all"
      >
        <PlusIcon class="w-4 h-4" />
        <span>Create New Watchlist</span>
      </NuxtLink>
    </div>

    <!-- Watchlist List Cards -->
    <p v-if="actionError" role="alert" class="text-sm text-red-300">{{ actionError }}</p>
    <div v-if="error" role="alert" class="rounded-xl bg-red-500/10 p-4 text-sm text-red-300">
      Failed to load data. <button class="underline" @click="refresh()">Retry</button>
    </div>
    <div v-else-if="pending" class="p-8 text-center text-slate-400 text-sm">Loading watchlists...</div>

    <div
      v-else-if="!data?.data?.length"
      class="p-12 text-center bg-slate-900/90 border border-slate-800 rounded-2xl space-y-4"
    >
      <LayersIcon class="w-12 h-12 text-slate-600 mx-auto" />
      <div class="space-y-1">
        <h3 class="text-base font-bold text-white">No Active Watchlists</h3>
        <p class="text-xs text-slate-400">
          Create a watchlist to start tracking vulnerabilities in PostgreSQL, Nginx, Linux, etc.
        </p>
      </div>
      <NuxtLink
        to="/watchlists/create"
        class="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold transition-colors"
      >
        <span>Add Your First Stack</span>
      </NuxtLink>
    </div>

    <div v-else class="grid grid-cols-1 md:grid-cols-2 gap-6">
      <div
        v-for="wl in data.data"
        :key="wl.id"
        class="bg-slate-900/90 border border-slate-800 hover:border-slate-700 p-6 rounded-2xl shadow-xl space-y-4 transition-all flex flex-col justify-between"
      >
        <div class="space-y-3">
          <div class="flex items-center justify-between">
            <h3 class="text-lg font-bold text-white">{{ wl.name }}</h3>
            <span
              class="px-2.5 py-1 rounded-full text-xs font-mono font-bold bg-cyan-500/10 text-cyan-400 border border-cyan-500/20"
            >
              {{ wl.productCount }} Component{{ wl.productCount !== 1 ? 's' : '' }}
            </span>
          </div>

          <p class="text-xs text-slate-400 leading-relaxed">
            {{ wl.description || 'No description provided.' }}
          </p>

          <details v-if="wl.reviewItems.length" class="text-xs text-amber-300">
            <summary class="cursor-pointer">Needs review ({{ wl.reviewItems.length }})</summary>
            <ul class="mt-2 space-y-1">
              <li v-for="item in wl.reviewItems" :key="item.cveId">
                <NuxtLink class="underline" :to="`/vulnerabilities/${item.cveId}`">{{ item.cveId }}</NuxtLink>
                — {{ item.reason }}
              </li>
            </ul>
          </details>

          <!-- Component Badges -->
          <div class="flex flex-wrap gap-1.5 pt-1">
            <span
              v-for="(prod, idx) in wl.products"
              :key="idx"
              class="px-2 py-0.5 rounded bg-slate-950 text-slate-300 font-mono text-[11px] border border-slate-800"
            >
              {{ prod.vendor }}/{{ prod.product }}
              <span class="text-amber-400">({{ prod.versions ? prod.versions.join(', ') : '*' }})</span>
            </span>
          </div>
        </div>

        <div
          class="border-t border-slate-800/80 pt-4 flex items-center justify-between text-xs text-slate-400"
        >
          <div>
            <span
              >Active Alerts: <strong class="text-red-400 font-mono">{{ wl.alertCount }}</strong></span
            >
          </div>

          <div class="flex items-center gap-3">
            <NuxtLink :to="`/watchlists/${wl.id}`" class="text-cyan-400 hover:text-cyan-300 font-semibold">
              Edit
            </NuxtLink>
            <button class="text-red-400 hover:text-red-300 font-semibold" @click="archiveWatchlist(wl.id)">
              Archive
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { WatchlistSummary } from '#shared/watchlist';
import { Plus as PlusIcon, Layers as LayersIcon } from '@lucide/vue';

const actionError = ref('');
const { data, pending, refresh, error } = await useFetch<{ data: WatchlistSummary[] }>('/api/watchlists');

const archiveWatchlist = async (id: number) => {
  if (
    confirm('Archive this watchlist? Monitoring stops. Alert history and the watchlist name are retained.')
  ) {
    actionError.value = '';
    try {
      await $fetch(`/api/watchlists/${id}`, { method: 'DELETE' });
      await refresh();
    } catch {
      actionError.value = 'Could not archive the watchlist. Please try again.';
    }
  }
};
</script>
