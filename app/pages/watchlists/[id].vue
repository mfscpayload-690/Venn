<template>
  <div class="max-w-3xl mx-auto space-y-6">
    <div>
      <NuxtLink to="/watchlists" class="text-xs font-semibold text-cyan-400 hover:underline">
        ← Back to Watchlists
      </NuxtLink>
      <h1 class="text-2xl font-bold text-white tracking-tight mt-2">Edit Technology Watchlist</h1>
      <p class="text-xs text-slate-400">Update monitored components and risk matching criteria.</p>
    </div>

    <div v-if="pending" class="p-8 text-center text-slate-400 text-sm">
      Loading watchlist configuration...
    </div>

    <div
      v-else-if="error"
      class="p-8 bg-red-500/10 border border-red-500/30 rounded-2xl text-red-400 text-center"
    >
      <h3 class="font-bold text-base">Unable to load watchlist</h3>
      <p class="text-xs text-red-300 mt-1">The requested watchlist could not be loaded.</p>
      <button class="underline" @click="refresh()">Retry</button>
    </div>

    <form
      v-else
      class="bg-slate-900/90 border border-slate-800 p-6 sm:p-8 rounded-2xl shadow-xl space-y-6"
      @submit.prevent="submitForm"
    >
      <!-- Name & Description -->
      <div class="space-y-4">
        <div>
          <label class="block text-xs font-semibold text-slate-300 uppercase tracking-wider font-mono mb-1">
            Watchlist Name *
          </label>
          <input
            v-model="name"
            type="text"
            required
            class="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
          />
        </div>

        <div>
          <label class="block text-xs font-semibold text-slate-300 uppercase tracking-wider font-mono mb-1">
            Description
          </label>
          <textarea
            v-model="description"
            rows="2"
            class="w-full px-4 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
          ></textarea>
        </div>
      </div>

      <!-- Quick Preset Suggestions -->
      <div class="space-y-2 border-t border-slate-800 pt-6">
        <label class="block text-xs font-semibold text-slate-400 font-mono uppercase tracking-wider">
          Quick Preset Additions
        </label>
        <div class="flex flex-wrap gap-2">
          <button
            v-for="preset in presets"
            :key="preset.product"
            type="button"
            class="px-2.5 py-1 rounded-lg bg-slate-800/80 hover:bg-slate-700 border border-slate-700 text-xs text-cyan-300 font-mono transition-colors"
            @click="addPreset(preset)"
          >
            + {{ preset.vendor }}/{{ preset.product }}
          </button>
        </div>
      </div>

      <!-- Component Products List -->
      <div class="space-y-3 border-t border-slate-800 pt-6">
        <div class="flex items-center justify-between">
          <label class="block text-xs font-semibold text-slate-300 uppercase tracking-wider font-mono">
            Monitored Software & OS Components *
          </label>
          <button
            type="button"
            class="text-xs font-semibold text-cyan-400 hover:underline inline-flex items-center gap-1"
            @click="addProduct"
          >
            + Add Another Product
          </button>
        </div>

        <div
          v-for="(prod, idx) in products"
          :key="idx"
          class="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3"
        >
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label class="block text-[10px] font-mono uppercase text-slate-400 mb-1">Vendor *</label>
              <input
                v-model="prod.vendor"
                type="text"
                required
                class="w-full px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-cyan-500"
              />
            </div>
            <div>
              <label class="block text-[10px] font-mono uppercase text-slate-400 mb-1">Product *</label>
              <input
                v-model="prod.product"
                type="text"
                required
                class="w-full px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-cyan-500"
              />
            </div>
            <div>
              <label class="block text-[10px] font-mono uppercase text-slate-400 mb-1"
                >Versions (comma-separated)</label
              >
              <input
                v-model="prod.versionInput"
                type="text"
                placeholder="e.g. 14.*, *"
                class="w-full px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-xs text-amber-400 font-mono placeholder-slate-600 focus:outline-none focus:border-cyan-500"
              />
            </div>
          </div>

          <div v-if="products.length > 1" class="text-right">
            <button
              type="button"
              class="text-[11px] text-red-400 hover:underline"
              @click="removeProduct(idx)"
            >
              Remove Component
            </button>
          </div>
        </div>
      </div>

      <!-- Thresholds -->
      <div class="border-t border-slate-800 pt-6 space-y-4">
        <label class="block text-xs font-semibold text-slate-300 uppercase tracking-wider font-mono">
          Alert Rules & Thresholds
        </label>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label class="block text-xs text-slate-400 mb-1"
              >Minimum CVSS Score: <strong>{{ minCvssScore }}</strong></label
            >
            <input
              v-model.number="minCvssScore"
              type="range"
              min="0"
              max="10"
              step="0.5"
              class="w-full accent-cyan-500"
            />
          </div>
          <div class="flex items-center">
            <label class="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
              <input v-model="alertOnKevOnly" type="checkbox" class="accent-cyan-500 rounded" />
              <span>Alert only on CISA KEV Exploited Vulns</span>
            </label>
          </div>
          <label class="inline-flex items-center gap-2 text-xs text-slate-300">
            <input v-model="requirePoC" type="checkbox" class="accent-cyan-500 rounded" />
            Require proof-of-concept evidence
          </label>
        </div>
      </div>

      <!-- Submit Button -->
      <div class="border-t border-slate-800 pt-6 flex justify-end gap-3">
        <NuxtLink
          to="/watchlists"
          class="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs text-slate-300 font-semibold"
        >
          Cancel
        </NuxtLink>
        <button
          type="submit"
          :disabled="isSubmitting"
          class="px-6 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 text-white font-bold text-xs shadow-lg shadow-cyan-500/25 transition-all disabled:opacity-50"
        >
          {{ isSubmitting ? 'Updating Watchlist...' : 'Save Changes' }}
        </button>
      </div>
      <p v-if="saveError" role="alert" class="text-sm text-red-300">{{ saveError }}</p>
    </form>
  </div>
</template>

<script setup lang="ts">
import type { Watchlist, ComponentInput } from '#shared/watchlist';
import { ref, watch } from 'vue';

const route = useRoute();
const router = useRouter();
const watchlistId = route.params.id;

const { data, pending, error, refresh } = await useFetch<Watchlist>(`/api/watchlists/${watchlistId}`);

const name = ref('');
const description = ref('');
const minCvssScore = ref(7.0);
const alertOnKevOnly = ref(false);
const requirePoC = ref(false);
const isSubmitting = ref(false);
const products = ref<ComponentInput[]>([]);

const presets = [
  { vendor: 'postgresql', product: 'postgresql', version: '14.*', type: 'database' },
  { vendor: 'nginx', product: 'nginx', version: '1.24.*', type: 'webserver' },
  { vendor: 'openssh', product: 'openssh', version: '9.*', type: 'app' },
  { vendor: 'docker', product: 'docker', version: '24.*', type: 'container' },
  { vendor: 'ubuntu', product: 'linux', version: '24.04', type: 'os' },
  { vendor: 'nodejs', product: 'node.js', version: '20.*', type: 'runtime' },
];

const populateFromData = (val: Watchlist | null | undefined) => {
  if (!val) return;
  name.value = val.name || '';
  description.value = val.description || '';
  minCvssScore.value = val.minCvssScore ?? 7.0;
  alertOnKevOnly.value = Boolean(val.alertOnKevOnly);
  requirePoC.value = val.requirePoC;

  if (Array.isArray(val.products) && val.products.length > 0) {
    products.value = val.products.map((p) => ({
      vendor: p.vendor,
      product: p.product,
      versionInput: Array.isArray(p.versions) ? p.versions.join(', ') : p.version || '*',
      type: p.type || 'app',
    }));
  } else {
    products.value = [{ vendor: '', product: '', versionInput: '*', type: 'app' }];
  }
};

watch(data, (newVal) => populateFromData(newVal), { immediate: true });

const addProduct = () => {
  products.value.push({ vendor: '', product: '', versionInput: '*', type: 'app' });
};

const addPreset = (preset: (typeof presets)[number]) => {
  products.value.push({
    vendor: preset.vendor,
    product: preset.product,
    versionInput: preset.version,
    type: preset.type,
  });
};

const removeProduct = (idx: number) => {
  products.value.splice(idx, 1);
};

const saveError = ref('');
const submitForm = async () => {
  saveError.value = '';
  isSubmitting.value = true;
  try {
    const formattedProducts = products.value.map((p) => ({
      vendor: p.vendor.trim(),
      product: p.product.trim(),
      versions: (p.versionInput.trim() || '*').split(',').map((value) => value.trim()),
      type: p.type || 'app',
    }));

    await $fetch(`/api/watchlists/${watchlistId}`, {
      method: 'PUT',
      body: {
        name: name.value,
        description: description.value,
        minCvssScore: minCvssScore.value,
        alertOnKevOnly: alertOnKevOnly.value,
        requirePoC: requirePoC.value,
        products: formattedProducts,
      },
    });

    await router.push('/watchlists');
  } catch (err) {
    saveError.value = watchlistError(err, 'Unable to save the watchlist. Check your entries and try again.');
  } finally {
    isSubmitting.value = false;
  }
};
</script>
