<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { Input } from '@/components/ui/input'
import { ArrowDownUp, Search } from '@lucide/vue'
import type { LinkOrder, LinkSort, LinkStatusFilter, OwnedFilter } from '@/composables/useLinks'
import { useTaxonomy } from '@/composables/useTaxonomy'

const search = defineModel<string>('search', { required: true })
const status = defineModel<LinkStatusFilter>('status', { required: true })
const sort = defineModel<LinkSort>('sort', { required: true })
const order = defineModel<LinkOrder>('order', { required: true })
const tag = defineModel<number | null>('tag', { required: true })
const folder = defineModel<OwnedFilter>('folder', { required: true })
const domain = defineModel<OwnedFilter>('domain', { required: true })

const { tags, folders, ensureLoaded, verifiedDomains } = useTaxonomy()

onMounted(ensureLoaded)

const domains = computed(() => verifiedDomains())

/**
 * The selects speak strings; the filters are an ID, the literal "none", or off.
 * Both directions of that mapping live here so the composable never sees a
 * string that happens to look like a number.
 */
function toOwnedFilter(value: string): OwnedFilter {
  if (value === '') return null
  if (value === 'none') return 'none'
  return Number(value)
}

function fromOwnedFilter(value: OwnedFilter): string {
  return value === null ? '' : String(value)
}

const statuses: Array<{ value: LinkStatusFilter; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'active', label: 'Active' },
  { value: 'paused', label: 'Paused' },
  { value: 'expired', label: 'Expired' },
]

const selectClass =
  'bg-neutral-950 border border-neutral-800 text-neutral-300 text-xs rounded-lg h-9 px-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/50'
</script>

<template>
  <div class="flex flex-col lg:flex-row gap-3 lg:items-center lg:justify-between">
    <div class="relative flex-1 max-w-sm">
      <Search class="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-600" />
      <Input
        v-model="search"
        placeholder="Search by path or destination..."
        class="bg-neutral-950 border-neutral-800 focus-visible:ring-emerald-500/50 rounded-lg pl-9 h-9 text-sm"
      />
    </div>

    <div class="flex flex-wrap items-center gap-2">
      <div class="flex items-center rounded-lg border border-neutral-800 bg-neutral-950 p-0.5">
        <button
          v-for="option in statuses"
          :key="option.value"
          type="button"
          :class="[
            'px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors',
            status === option.value
              ? 'bg-emerald-500/15 text-emerald-400'
              : 'text-neutral-500 hover:text-neutral-300',
          ]"
          @click="status = option.value"
        >
          {{ option.label }}
        </button>
      </div>

      <select
        v-if="tags.length"
        :value="tag === null ? '' : String(tag)"
        :class="selectClass"
        aria-label="Filter by tag"
        @change="
          tag =
            ($event.target as HTMLSelectElement).value === ''
              ? null
              : Number(($event.target as HTMLSelectElement).value)
        "
      >
        <option value="">All tags</option>
        <option v-for="option in tags" :key="option.id" :value="String(option.id)">
          {{ option.name }}
        </option>
      </select>

      <select
        v-if="folders.length"
        :value="fromOwnedFilter(folder)"
        :class="selectClass"
        aria-label="Filter by folder"
        @change="folder = toOwnedFilter(($event.target as HTMLSelectElement).value)"
      >
        <option value="">All folders</option>
        <option value="none">Unfiled</option>
        <option v-for="option in folders" :key="option.id" :value="String(option.id)">
          {{ option.name }}
        </option>
      </select>

      <select
        v-if="domains.length"
        :value="fromOwnedFilter(domain)"
        :class="selectClass"
        aria-label="Filter by domain"
        @change="domain = toOwnedFilter(($event.target as HTMLSelectElement).value)"
      >
        <option value="">All domains</option>
        <option value="none">Default route</option>
        <option v-for="option in domains" :key="option.id" :value="String(option.id)">
          {{ option.domain }}
        </option>
      </select>

      <select v-model="sort" :class="selectClass" aria-label="Sort links by">
        <option value="created_at">Created</option>
        <option value="hash">Path</option>
        <option value="expires_at">Expiry</option>
      </select>

      <button
        type="button"
        :class="selectClass + ' flex items-center gap-1.5 hover:text-emerald-400'"
        :title="order === 'desc' ? 'Descending' : 'Ascending'"
        @click="order = order === 'desc' ? 'asc' : 'desc'"
      >
        <ArrowDownUp class="w-3.5 h-3.5" />
        {{ order === 'desc' ? 'Desc' : 'Asc' }}
      </button>
    </div>
  </div>
</template>
