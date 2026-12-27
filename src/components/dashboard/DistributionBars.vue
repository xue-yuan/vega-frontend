<script setup lang="ts">
import { computed } from 'vue'
import type { DistributionItem } from '@/lib/links'

const props = withDefaults(
  defineProps<{
    title: string
    items?: DistributionItem[]
    emptyLabel: string
    accent?: 'emerald' | 'blue' | 'violet' | 'amber' | 'teal'
    limit?: number
    windowDays?: number
  }>(),
  { accent: 'emerald', limit: 6, items: () => [] },
)

const barGradients = {
  emerald: 'from-emerald-500 to-teal-400',
  blue: 'from-blue-500 to-cyan-400',
  violet: 'from-violet-500 to-purple-400',
  amber: 'from-amber-500 to-orange-400',
  teal: 'from-teal-500 to-emerald-400',
}

const shown = computed(() => props.items.slice(0, props.limit))

// Bars are scaled against the largest value rather than the total, so a long
// tail stays readable.
const max = computed(() => Math.max(...props.items.map((i) => i.value), 1))
</script>

<template>
  <div class="bg-neutral-950/40 border border-neutral-800/60 p-5 rounded-2xl space-y-4">
    <h4
      class="text-xs font-bold text-neutral-400 uppercase tracking-wider flex items-center gap-1.5"
    >
      <slot name="icon" />
      {{ title }}
      <span v-if="windowDays" class="text-neutral-600 font-normal normal-case tracking-normal">
        — {{ windowDays }}d
      </span>
    </h4>

    <div v-if="shown.length" class="space-y-3">
      <div v-for="item in shown" :key="item.name" class="space-y-1">
        <div class="flex justify-between text-xs">
          <span class="text-neutral-300 truncate max-w-[70%]" :title="item.name">
            {{ item.name || emptyLabel }}
          </span>
          <span class="text-neutral-500 shrink-0 ml-2 tabular-nums">{{ item.value }}</span>
        </div>
        <div class="h-1.5 bg-neutral-800 rounded-full overflow-hidden">
          <div
            class="h-full bg-gradient-to-r rounded-full transition-all duration-500"
            :class="barGradients[accent]"
            :style="{ width: `${Math.round((item.value / max) * 100)}%` }"
          ></div>
        </div>
      </div>
    </div>
    <p v-else class="text-xs text-neutral-600 py-4 text-center">No data yet</p>
  </div>
</template>
