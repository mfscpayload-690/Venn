<template>
  <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
    <!-- Critical Risk Card -->
    <div
      class="bg-slate-900/90 border border-red-500/30 hover:border-red-500/50 rounded-2xl p-5 shadow-lg shadow-red-950/20 backdrop-blur-sm transition-all"
    >
      <div class="flex items-center justify-between">
        <span class="text-xs font-semibold uppercase tracking-wider text-red-400 font-mono"
          >Critical Risk</span
        >
        <div class="p-2 rounded-xl bg-red-500/10 text-red-400 border border-red-500/20">
          <AlertOctagonIcon class="w-5 h-5" />
        </div>
      </div>
      <div class="mt-3 flex items-baseline justify-between">
        <span class="text-3xl font-extrabold text-white font-mono">{{ summary?.criticalCount ?? 0 }}</span>
        <span class="text-xs text-red-400 font-medium">CVSS 9.0 – 10.0</span>
      </div>
      <p class="mt-2 text-xs text-slate-400">Requires immediate patch execution</p>
    </div>

    <!-- High Risk Card -->
    <div
      class="bg-slate-900/90 border border-orange-500/30 hover:border-orange-500/50 rounded-2xl p-5 shadow-lg shadow-orange-950/20 backdrop-blur-sm transition-all"
    >
      <div class="flex items-center justify-between">
        <span class="text-xs font-semibold uppercase tracking-wider text-orange-400 font-mono"
          >High Risk</span
        >
        <div class="p-2 rounded-xl bg-orange-500/10 text-orange-400 border border-orange-500/20">
          <AlertTriangleIcon class="w-5 h-5" />
        </div>
      </div>
      <div class="mt-3 flex items-baseline justify-between">
        <span class="text-3xl font-extrabold text-white font-mono">{{ summary?.highCount ?? 0 }}</span>
        <span class="text-xs text-orange-400 font-medium">CVSS 7.0 – 8.9</span>
      </div>
      <p class="mt-2 text-xs text-slate-400">Remediate in next release window</p>
    </div>

    <!-- Active Exploits (CISA KEV) -->
    <div
      class="bg-slate-900/90 border border-amber-500/30 hover:border-amber-500/50 rounded-2xl p-5 shadow-lg shadow-amber-950/20 backdrop-blur-sm transition-all"
    >
      <div class="flex items-center justify-between">
        <span class="text-xs font-semibold uppercase tracking-wider text-amber-400 font-mono"
          >CISA KEV Exploited</span
        >
        <div class="p-2 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20">
          <FlameIcon class="w-5 h-5" />
        </div>
      </div>
      <div class="mt-3 flex items-baseline justify-between">
        <span class="text-3xl font-extrabold text-white font-mono">{{
          summary?.activeExploitCount ?? 0
        }}</span>
        <span class="text-xs text-amber-400 font-mono">Active In Wild</span>
      </div>
      <p class="mt-2 text-xs text-slate-400">Targeted by active exploit campaigns</p>
    </div>

    <!-- Monitored Watchlists -->
    <div
      class="bg-slate-900/90 border border-slate-800 hover:border-cyan-500/40 rounded-2xl p-5 shadow-lg backdrop-blur-sm transition-all"
    >
      <div class="flex items-center justify-between">
        <span class="text-xs font-semibold uppercase tracking-wider text-cyan-400 font-mono"
          >Monitored Stacks</span
        >
        <div class="p-2 rounded-xl bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
          <LayersIcon class="w-5 h-5" />
        </div>
      </div>
      <div class="mt-3 flex items-baseline justify-between">
        <span class="text-3xl font-extrabold text-white font-mono">{{ summary?.watchlistsCount ?? 0 }}</span>
        <span class="text-xs text-cyan-400 font-medium">Active Watchlists</span>
      </div>
      <p class="mt-2 text-xs text-slate-400">Monitoring PostgreSQL, Nginx, Linux</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import {
  AlertOctagon as AlertOctagonIcon,
  AlertTriangle as AlertTriangleIcon,
  Flame as FlameIcon,
  Layers as LayersIcon,
} from '@lucide/vue';

defineProps({
  summary: {
    type: Object,
    default: () => ({}),
  },
});
</script>
