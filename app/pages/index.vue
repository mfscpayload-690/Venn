<template>
  <div class="space-y-8">
    <!-- Hero Header -->
    <div
      class="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-gradient-to-r from-slate-900 via-slate-900 to-slate-950 p-6 rounded-2xl border border-slate-800 shadow-xl"
    >
      <div>
        <h1 class="text-2xl sm:text-3xl font-extrabold text-white tracking-tight flex items-center gap-3">
          <span>Vulnerability Security Posture</span>
        </h1>
        <p class="mt-1 text-sm text-slate-400">
          Context-aware risk intelligence tailored to your active technology stack.
        </p>
      </div>
      <div class="flex items-center gap-3">
        <NuxtLink
          to="/watchlists/create"
          class="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 text-white text-sm font-semibold shadow-lg shadow-cyan-500/25 transition-all duration-200"
        >
          <PlusIcon class="w-4 h-4" />
          <span>Add Monitored Stack</span>
        </NuxtLink>
        <button
          class="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition-colors"
          title="Refresh metrics"
          @click="refreshDashboard"
        >
          <RefreshCwIcon class="w-4 h-4" :class="{ 'animate-spin': isRefreshing }" />
        </button>
      </div>
    </div>

    <p v-if="actionError" role="alert" class="text-sm text-red-300">{{ actionError }}</p>
    <div v-if="error" role="alert" class="rounded-xl bg-red-500/10 p-4 text-sm text-red-300">
      Failed to load data. <button class="underline" @click="refresh()">Retry</button>
    </div>
    <template v-else>
      <!-- Summary Metrics -->
      <section
        v-if="data?.summary.watchlistsCount === 0"
        class="rounded-2xl border border-cyan-400/30 bg-cyan-950/30 p-6"
      >
        <h2 class="font-semibold text-xl">Create your first watchlist</h2>
        <p class="my-3 text-sm text-slate-300">
          Add a product, vendor and installed version to start matching vulnerabilities.
        </p>
        <NuxtLink to="/watchlists/create" class="text-cyan-300 underline">Add a product</NuxtLink>
      </section>
      <DashboardSummary :summary="data?.summary" />

      <!-- Main Dashboard Grid -->
      <div class="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <!-- High-Risk Alerts Table (2 Columns) -->
        <div class="lg:col-span-2 space-y-4">
          <div class="flex items-center justify-between">
            <h2 class="text-lg font-bold text-white flex items-center gap-2">
              <ShieldAlertIcon class="w-5 h-5 text-red-400" />
              <span>High-Priority Alerts</span>
            </h2>
            <NuxtLink to="/alerts" class="text-xs font-semibold text-cyan-400 hover:underline">
              View all alerts →
            </NuxtLink>
          </div>

          <div class="bg-slate-900/90 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
            <div v-if="!data?.recentAlerts?.length" class="p-8 text-center text-slate-400 text-sm">
              No active unacknowledged alerts found. All tracked watchlists are secure!
            </div>

            <div v-else class="divide-y divide-slate-800/80">
              <div
                v-for="alert in data.recentAlerts"
                :key="alert.id"
                class="p-4 sm:p-5 hover:bg-slate-800/50 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div class="space-y-1.5 flex-1">
                  <div class="flex items-center gap-2.5 flex-wrap">
                    <NuxtLink
                      :to="`/vulnerabilities/${alert.cveId}`"
                      class="font-mono font-bold text-cyan-400 hover:text-cyan-300 text-sm"
                    >
                      {{ alert.cveId }}
                    </NuxtLink>

                    <SeverityBadge :severity="alert.severity" :score="alert.riskScore" />

                    <span
                      v-if="alert.isKnownExploited"
                      class="px-2 py-0.5 rounded text-[10px] font-bold font-mono bg-red-500/20 text-red-400 border border-red-500/30"
                    >
                      CISA KEV
                    </span>
                  </div>

                  <div class="text-xs text-slate-400 flex items-center gap-2">
                    <span
                      >Stack: <strong class="text-slate-200">{{ alert.watchlistName }}</strong></span
                    >
                    <span>•</span>
                    <span>Published: {{ formatDate(alert.publishedDate) }}</span>
                  </div>
                </div>

                <div class="flex items-center gap-2 shrink-0">
                  <button
                    class="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-emerald-950/40 hover:text-emerald-400 text-slate-300 border border-slate-700 hover:border-emerald-500/30 text-xs font-semibold transition-all"
                    @click="acknowledgeAlert(alert.id)"
                  >
                    Acknowledge
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Top Critical Vulnerabilities Feed (1 Column) -->
        <div class="space-y-4">
          <div class="flex items-center justify-between">
            <h2 class="text-lg font-bold text-white flex items-center gap-2">
              <FlameIcon class="w-5 h-5 text-amber-400" />
              <span>Top Threat Feed</span>
            </h2>
            <NuxtLink to="/vulnerabilities" class="text-xs font-semibold text-cyan-400 hover:underline">
              Explore Corpus →
            </NuxtLink>
          </div>

          <div class="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 space-y-3 shadow-xl">
            <div
              v-for="vuln in data?.topVulnerabilities"
              :key="vuln.id"
              class="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800/80 hover:border-slate-700 transition-colors space-y-2"
            >
              <div class="flex items-center justify-between">
                <NuxtLink
                  :to="`/vulnerabilities/${vuln.cveId}`"
                  class="font-mono text-sm font-bold text-slate-200 hover:text-cyan-400"
                >
                  {{ vuln.cveId }}
                </NuxtLink>
                <SeverityBadge
                  :severity="(vuln.cvssScore ?? 0) >= 9 ? 'critical' : 'high'"
                  :score="vuln.cvssScore ?? undefined"
                />
              </div>

              <p class="text-xs text-slate-400 line-clamp-2 leading-relaxed">
                {{ vuln.description }}
              </p>
            </div>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import {
  Plus as PlusIcon,
  RefreshCw as RefreshCwIcon,
  ShieldAlert as ShieldAlertIcon,
  Flame as FlameIcon,
} from '@lucide/vue';

const actionError = ref('');
const { data, refresh, error } = await useFetch('/api/dashboard');
const isRefreshing = ref(false);

const refreshDashboard = async () => {
  isRefreshing.value = true;
  await refresh();
  setTimeout(() => (isRefreshing.value = false), 400);
};

const acknowledgeAlert = async (alertId: number) => {
  actionError.value = '';
  try {
    await $fetch(`/api/alerts/${alertId}/ack`, {
      method: 'POST',
      body: { comment: 'Acknowledged via Dashboard' },
    });
    await refresh();
  } catch {
    actionError.value = 'Could not acknowledge the alert. Please try again.';
  }
};

const formatDate = (dateStr: string | null) => {
  if (!dateStr) return 'N/A';
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};
</script>
