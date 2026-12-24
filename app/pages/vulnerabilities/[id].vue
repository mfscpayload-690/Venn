<template>
  <div class="space-y-6 max-w-5xl mx-auto">
    <!-- Back Link -->
    <div>
      <NuxtLink
        to="/vulnerabilities"
        class="text-xs font-semibold text-cyan-400 hover:underline inline-flex items-center gap-1"
      >
        ← Back to Vulnerability Search
      </NuxtLink>
    </div>

    <!-- Error State -->
    <div v-if="error" class="p-8 bg-red-500/10 border border-red-500/30 rounded-2xl text-red-400 text-center">
      <h2 class="text-lg font-bold">Unable to load vulnerability</h2>
      <p class="text-xs mt-1 text-red-300">The requested CVE record could not be retrieved.</p>
      <button class="underline" @click="refresh()">Retry</button>
    </div>

    <!-- Main Detail Card -->
    <div v-else-if="data" class="space-y-6">
      <!-- CVE Header -->
      <div class="bg-slate-900/90 border border-slate-800 p-6 sm:p-8 rounded-2xl shadow-xl space-y-4">
        <div
          class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4"
        >
          <div>
            <h1 class="text-3xl font-extrabold font-mono text-white tracking-tight">{{ data.cveId }}</h1>
            <p class="text-xs text-slate-400 mt-1">Published: {{ formatDate(data.publishedDate) }}</p>
          </div>

          <div class="flex items-center gap-3">
            <span v-if="data.vulnStatus === 'Rejected'" class="text-amber-400">Rejected</span>
            <SeverityBadge :severity="severityFor(data.cvssScore)" :score="data.cvssScore ?? undefined" />
            <span
              v-if="data.isKnownExploited"
              class="px-3 py-1 rounded-full text-xs font-bold font-mono bg-red-500/20 text-red-400 border border-red-500/30"
            >
              CISA KEV EXPLOITED
            </span>
          </div>
        </div>

        <!-- Description -->
        <div class="space-y-2">
          <h3 class="text-xs font-semibold uppercase tracking-wider text-slate-400 font-mono">Description</h3>
          <p class="text-sm text-slate-200 leading-relaxed font-sans">{{ data.description }}</p>
        </div>

        <!-- CVSS Vector -->
        <div
          v-if="data.cvssVector"
          class="bg-slate-950 p-3 rounded-xl border border-slate-800/80 text-xs font-mono text-slate-400 flex items-center justify-between"
        >
          <span>CVSS Vector: {{ data.cvssVector }}</span>
        </div>
      </div>

      <!-- Affected Products Table -->
      <div class="bg-slate-900/90 border border-slate-800 p-6 rounded-2xl shadow-xl space-y-4">
        <h3 class="text-sm font-bold text-white uppercase tracking-wider font-mono">
          Affected Technology Components
        </h3>
        <p v-if="data.configurations" class="text-xs text-slate-400">
          Product ranges are shown separately. Additional environment conditions may apply.
        </p>
        <div class="overflow-x-auto">
          <table class="w-full text-left text-xs">
            <thead class="bg-slate-950 text-slate-400 font-mono uppercase">
              <tr>
                <th class="p-3">Vendor</th>
                <th class="p-3">Product</th>
                <th class="p-3">Version Range</th>
                <th class="p-3">Type</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-800">
              <tr
                v-for="(prod, idx) in data.affectedProducts"
                :key="idx"
                class="hover:bg-slate-800/30 font-mono"
              >
                <td class="p-3 text-cyan-400 font-semibold">{{ prod.vendor }}</td>
                <td class="p-3 text-white">{{ prod.product }}</td>
                <td class="p-3 text-amber-400">{{ versionLabel(prod) }}</td>
                <td class="p-3 text-slate-400 uppercase">
                  {{
                    prod.type === 'a' ? 'Application' : prod.type === 'o' ? 'Operating System' : 'Hardware'
                  }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- Remediation & References -->
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <!-- Remediation -->
        <div class="bg-slate-900/90 border border-emerald-500/30 p-6 rounded-2xl shadow-xl space-y-3">
          <h3 class="text-sm font-bold text-emerald-400 uppercase tracking-wider font-mono">
            Remediation Guidance
          </h3>
          <p class="text-xs text-slate-300 leading-relaxed font-sans">
            {{
              data.remediationGuidance ||
              'Apply official vendor backported updates or upgrade component packages immediately.'
            }}
          </p>
        </div>

        <!-- References -->
        <div class="bg-slate-900/90 border border-slate-800 p-6 rounded-2xl shadow-xl space-y-3">
          <h3 class="text-sm font-bold text-white uppercase tracking-wider font-mono">
            Official References & Advisories
          </h3>
          <ul class="space-y-2">
            <li v-for="(ref, idx) in data.references" :key="idx" class="text-xs truncate">
              <a
                :href="ref.url"
                target="_blank"
                rel="noopener"
                class="text-cyan-400 hover:underline flex items-center gap-1 font-mono"
              >
                <span>🔗</span>
                <span class="truncate">{{ ref.url }}</span>
              </a>
            </li>
          </ul>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { versionLabel } from '#shared/watchlist';
import { severityFor } from '#shared/severity';
const route = useRoute();
const cveId = route.params.id;

const { data, error, refresh } = await useFetch(`/api/vulnerabilities/${cveId}`);

const formatDate = (dateStr: string | null) => {
  if (!dateStr) return 'N/A';
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
};
</script>
