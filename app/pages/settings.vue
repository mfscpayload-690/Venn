<template>
  <section class="max-w-xl mx-auto rounded-2xl border border-slate-800 bg-slate-900 p-7">
    <h1 class="text-2xl font-bold">Account settings</h1>
    <p class="mt-3 text-slate-300">
      Signed in with GitHub as <strong>@{{ identity.user?.login }}</strong
      >.
    </p>
    <h2 class="mt-8 font-semibold">Sessions</h2>
    <p class="mt-2 text-sm text-slate-400">
      Sessions expire after seven days. Sign out everywhere to end access on all devices, including this one.
    </p>
    <button
      :disabled="pending"
      class="mt-5 rounded-lg border border-cyan-500 px-4 py-2 text-cyan-300"
      @click="revoke"
    >
      Sign out everywhere
    </button>
    <p v-if="error" role="alert" class="mt-3 text-red-300">Could not end all sessions. Please try again.</p>
  </section>
</template>
<script setup lang="ts">
const identity = useIdentity();
const pending = ref(false);
const error = ref(false);
async function revoke() {
  pending.value = true;
  try {
    await $fetch('/api/auth/revoke-sessions', { method: 'POST', body: {} });
    window.location.replace('/login');
  } catch {
    error.value = true;
    pending.value = false;
  }
}
</script>
