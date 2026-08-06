<template>
  <div class="space-y-6">
    <!-- Header -->
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <h1 class="text-2xl font-bold text-white tracking-tight">Vulnerability Corpus</h1>
        <p class="text-xs text-slate-400">Search and filter over 300,000 vulnerability records from NVD & CISA KEV.</p>
      </div>
    </div>

    <!-- Search & Filter Controls -->
    <div class="bg-slate-900/90 border border-slate-800 p-4 rounded-2xl shadow-lg space-y-4">
      <div class="flex flex-col md:flex-row gap-3">
        <!-- Free Text Search -->
        <div class="relative flex-1">
          <SearchIcon class="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
          <input
            v-model="search"
            @input="onSearchInput"
            type="text"
            placeholder="Search CVE ID (e.g. CVE-2024-6387), vendor, product, or description..."
            class="w-full pl-10 pr-4 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-500 transition-colors"
          />
        </div>

        <!-- Filter Selectors -->
        <div class="flex items-center gap-3">
          <label class="inline-flex items-center gap-2 cursor-pointer bg-slate-950 border border-slate-800 px-3 py-2 rounded-xl text-xs text-slate-300">
            <input type="checkbox" v-model="isKnownExploited" @change="fetchData" class="accent-cyan-500 rounded" />
            <span class="font-mono text-red-400 font-bold">CISA KEV Only</span>
          </label>

          <select
            v-model="minCvss"
            @change="fetchData"
            class="bg-slate-950 border border-slate-800 text-xs text-slate-300 px-3 py-2 rounded-xl focus:outline-none focus:border-cyan-500"
          >
            <option value="0">All CVSS Scores</option>
            <option value="9">Critical (9.0+)</option>
            <option value="7">High (7.0+)</option>
            <option value="4">Medium (4.0+)</option>
          </select>
        </div>
      </div>
    </div>

    <!-- Results Table -->
    <div class="bg-slate-900/90 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
      <div v-if="pending" class="p-8 text-center text-slate-400 text-sm">
        Loading vulnerability database...
      </div>

      <div v-else-if="!data?.data?.length" class="p-8 text-center text-slate-400 text-sm">
        No vulnerabilities found matching your search criteria.
      </div>

      <div v-else class="overflow-x-auto">
        <table class="w-full text-left text-xs text-slate-300">
          <thead class="bg-slate-950 border-b border-slate-800 text-slate-400 uppercase tracking-wider font-mono">
            <tr>
              <th class="p-4">CVE ID</th>
              <th class="p-4">Severity & Score</th>
              <th class="p-4">Description</th>
              <th class="p-4">Affected Products</th>
              <th class="p-4">Published</th>
              <th class="p-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-800/80">
            <tr v-for="item in data.data" :key="item.id" class="hover:bg-slate-800/40 transition-colors">
              <td class="p-4 font-mono font-bold text-cyan-400 whitespace-nowrap">
                <NuxtLink :to="`/vulnerabilities/${item.cveId}`" class="hover:underline">
                  {{ item.cveId }}
                </NuxtLink>
              </td>
              <td class="p-4 whitespace-nowrap">
                <SeverityBadge :severity="item.cvssScore >= 9 ? 'critical' : item.cvssScore >= 7 ? 'high' : 'medium'" :score="item.cvssScore" />
              </td>
              <td class="p-4 max-w-md truncate text-slate-300">
                {{ item.description }}
              </td>
              <td class="p-4 whitespace-nowrap font-mono text-[11px] text-slate-400">
                <div v-if="item.affectedProducts?.length">
                  <span class="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300">
                    {{ item.affectedProducts[0].vendor }}/{{ item.affectedProducts[0].product }}
                  </span>
                  <span v-if="item.affectedProducts.length > 1" class="ml-1 text-slate-500">
                    +{{ item.affectedProducts.length - 1 }} more
                  </span>
                </div>
                <span v-else class="text-slate-600">Unspecified</span>
              </td>
              <td class="p-4 whitespace-nowrap text-slate-400 font-mono">
                {{ formatDate(item.publishedDate) }}
              </td>
              <td class="p-4 text-right whitespace-nowrap">
                <NuxtLink
                  :to="`/vulnerabilities/${item.cveId}`"
                  class="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition-colors"
                >
                  View Details
                </NuxtLink>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Pagination Footer -->
      <div v-if="data?.pagination" class="p-4 border-t border-slate-800 bg-slate-950/60 flex items-center justify-between text-xs text-slate-400">
        <div>
          Showing page <strong>{{ data.pagination.page }}</strong> of <strong>{{ data.pagination.pages || 1 }}</strong> ({{ data.pagination.total }} total)
        </div>
        <div class="flex items-center space-x-2">
          <button
            :disabled="page <= 1"
            @click="prevPage"
            class="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed text-slate-200"
          >
            Previous
          </button>
          <button
            :disabled="page >= (data.pagination.pages || 1)"
            @click="nextPage"
            class="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed text-slate-200"
          >
            Next
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import { Search as SearchIcon } from 'lucide-vue-next';

const search = ref('');
const isKnownExploited = ref(false);
const minCvss = ref('0');
const page = ref(1);

const { data, pending, refresh } = await useFetch('/api/vulnerabilities', {
  query: {
    search,
    isKnownExploited,
    cvssMin: minCvss,
    page,
    limit: 15,
  },
  watch: [page],
});

let debounceTimer = null;
const onSearchInput = () => {
  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => {
    page.value = 1;
    refresh();
  }, 300);
};

const fetchData = () => {
  page.value = 1;
  refresh();
};

const prevPage = () => {
  if (page.value > 1) page.value--;
};

const nextPage = () => {
  if (data.value?.pagination?.pages && page.value < data.value.pagination.pages) {
    page.value++;
  }
};

const formatDate = (dateStr) => {
  if (!dateStr) return 'N/A';
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};
</script>
