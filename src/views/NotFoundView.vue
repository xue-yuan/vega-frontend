<script setup lang="ts">
import { useRouter } from 'vue-router'

const router = useRouter()
</script>

<template>
  <div
    class="min-h-screen bg-neutral-950 text-neutral-100 flex items-center justify-center p-6 relative font-sans overflow-hidden"
  >
    <div
      class="absolute w-[500px] h-[500px] rounded-full bg-rose-500/5 blur-[140px] -top-20 -left-20 pointer-events-none"
    />
    <div
      class="absolute w-[500px] h-[500px] rounded-full bg-orange-500/5 blur-[140px] -bottom-20 -right-20 pointer-events-none"
    />

    <div class="relative z-10 text-center space-y-6 max-w-md w-full">
      <div class="relative select-none">
        <span
          class="text-[10rem] font-black leading-none text-transparent bg-clip-text bg-gradient-to-b from-neutral-700 to-neutral-900"
        >
          404
        </span>
        <span
          class="absolute inset-0 flex items-center justify-center text-[10rem] font-black leading-none text-transparent bg-clip-text bg-gradient-to-b from-neutral-400 to-neutral-600 blur-[2px] opacity-30"
        >
          404
        </span>
      </div>

      <div class="space-y-3">
        <div
          class="mx-auto w-fit p-4 rounded-full bg-rose-950/30 border border-rose-500/20 text-rose-400"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            stroke-width="1.8"
            stroke="currentColor"
            class="w-8 h-8"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              d="M13.19 8.688a4.5 4.5 0 0 1 1.242 7.244l-4.5 4.5a4.5 4.5 0 0 1-6.364-6.364l1.757-1.757m13.35-.622 1.757-1.757a4.5 4.5 0 0 0-6.364-6.364l-4.5 4.5a4.5 4.5 0 0 0 1.242 7.244"
            />
          </svg>
        </div>

        <h1 class="text-2xl font-bold tracking-tight text-neutral-50">Short Link Not Found</h1>
        <p class="text-neutral-400 text-sm leading-relaxed">
          This link doesn't exist or may have been removed.<br />
          Double-check the URL and try again.
        </p>
      </div>

      <div class="flex flex-col sm:flex-row gap-3 justify-center pt-2">
        <button
          @click="router.push('/')"
          class="px-6 py-2.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 hover:border-neutral-600 text-neutral-200 text-sm font-medium transition-all duration-200"
        >
          Go Home
        </button>
        <button
          @click="router.push('/dashboard')"
          class="px-6 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-neutral-950 text-sm font-semibold transition-all duration-200 shadow-lg shadow-emerald-500/10"
        >
          My Dashboard
        </button>
      </div>
    </div>
  </div>
</template>
