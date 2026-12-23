<template>
  <span
    class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold uppercase tracking-wider font-mono border"
    :class="badgeClass"
  >
    <span class="w-1.5 h-1.5 rounded-full" :class="dotClass"></span>
    <span>{{ severity || 'UNKNOWN' }}</span>
    <span
      v-if="score !== undefined && score !== null"
      class="font-bold border-l pl-1.5 border-current/20 opacity-90"
    >
      {{ Number(score).toFixed(1) }}
    </span>
  </span>
</template>

<script setup lang="ts">
import { computed } from 'vue';

const props = defineProps({
  severity: {
    type: String,
    default: 'low',
  },
  score: {
    type: [Number, String],
    default: null,
  },
});

const badgeClass = computed(() => {
  const s = (props.severity || '').toLowerCase();
  switch (s) {
    case 'critical':
      return 'bg-red-500/10 text-red-400 border-red-500/30';
    case 'high':
      return 'bg-orange-500/10 text-orange-400 border-orange-500/30';
    case 'medium':
      return 'bg-amber-500/10 text-amber-400 border-amber-500/30';
    case 'low':
      return 'bg-slate-500/10 text-slate-400 border-slate-500/30';
    default:
      return 'bg-slate-800 text-slate-300 border-slate-700';
  }
});

const dotClass = computed(() => {
  const s = (props.severity || '').toLowerCase();
  switch (s) {
    case 'critical':
      return 'bg-red-400 animate-pulse';
    case 'high':
      return 'bg-orange-400';
    case 'medium':
      return 'bg-amber-400';
    case 'low':
      return 'bg-slate-400';
    default:
      return 'bg-slate-500';
  }
});
</script>
