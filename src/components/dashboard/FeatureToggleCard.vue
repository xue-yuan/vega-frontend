<script setup lang="ts">
import type { Component } from 'vue'
import { Check } from '@lucide/vue'

defineProps<{
  icon: Component
  title: string
  description: string
}>()

const model = defineModel<boolean>({ required: true })
</script>

<template>
  <button
    type="button"
    role="switch"
    :aria-checked="model"
    :class="[
      'cursor-pointer select-none text-left transition-all duration-300 border rounded-xl p-3.5 flex flex-col justify-between min-h-[100px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/50',
      model
        ? 'bg-emerald-950/20 border-emerald-500/30 text-emerald-400 shadow-md shadow-emerald-500/5'
        : 'bg-neutral-950/40 border-neutral-800/60 text-neutral-400 hover:bg-neutral-900/40 hover:border-neutral-700/60',
    ]"
    @click="model = !model"
  >
    <div class="flex items-start justify-between">
      <component
        :is="icon"
        class="w-5 h-5"
        :class="model ? 'text-emerald-400' : 'text-neutral-400'"
      />
      <div
        :class="[
          'w-4.5 h-4.5 rounded-full border flex items-center justify-center transition-colors duration-200',
          model
            ? 'bg-emerald-500 border-emerald-400 text-neutral-950'
            : 'border-neutral-800 bg-neutral-950',
        ]"
      >
        <Check v-if="model" class="w-3 h-3 stroke-[3]" />
      </div>
    </div>
    <div>
      <div class="text-xs font-bold text-neutral-200">{{ title }}</div>
      <div class="text-[10px] text-neutral-500 leading-tight mt-0.5">{{ description }}</div>
    </div>
  </button>
</template>
