<template>
  <main class="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-5">
    <section class="w-full max-w-md rounded-3xl border border-slate-800 bg-slate-900/80 p-8 shadow-2xl">
      <div class="flex items-center gap-3 text-xl font-bold">
        <ShieldAlert class="text-cyan-400" aria-hidden="true" /> Venn
      </div>
      <h1 class="mt-10 text-3xl font-bold tracking-tight">Monitor your stack</h1>
      <p class="mt-3 text-sm leading-6 text-slate-300">
        Sign in to track the software you use and review vulnerability alerts for your versions.
      </p>
      <button
        class="mt-7 w-full rounded-xl bg-cyan-300 py-3 font-semibold text-slate-950 hover:bg-cyan-200 disabled:opacity-50"
        :disabled="busy || !identity.configured"
        @click="login"
      >
        {{ busy ? 'Connecting…' : 'Continue with GitHub' }}
      </button>
      <p v-if="!identity.configured" role="status" class="mt-4 text-sm text-amber-200">
        GitHub sign-in is not configured on this server.
      </p>
      <div
        v-else-if="identity.failed || error || route.query.error"
        role="alert"
        class="mt-4 text-sm text-amber-200"
      >
        Sign-in could not be completed. Check that your GitHub email is verified, then try again.
        <button v-if="identity.failed" class="block underline mt-2" @click="reset">Clear this session</button>
      </div>
      <p class="mt-6 text-xs text-slate-400">
        Venn uses your GitHub profile and verified email. No repository access is needed.
      </p>
    </section>
  </main>
</template>
<script setup lang="ts">
import { ShieldAlert } from '@lucide/vue';
definePageMeta({ layout: false });
useHead({ title: 'Sign in · Venn' });
const route = useRoute();
const identity = useIdentity();
const busy = ref(false);
const error = ref(false);
async function login() {
  busy.value = true;
  try {
    const result = await $fetch<{ url: string }>('/api/auth/sign-in/social', { method: 'POST', body: {} });
    const url = new URL(result.url);
    if (url.origin !== 'https://github.com' || url.pathname !== '/login/oauth/authorize')
      throw new Error('Unexpected provider');
    window.location.assign(url.href);
  } catch {
    error.value = true;
    busy.value = false;
  }
}
async function reset() {
  try {
    await signOut();
  } catch {
    error.value = true;
  }
}
</script>
