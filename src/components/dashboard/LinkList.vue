<script setup lang="ts">
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { CheckSquare, ChevronLeft, ChevronRight, Link2, SearchX, Trash2, Upload } from '@lucide/vue'
import LinkCard from './LinkCard.vue'
import LinkListToolbar from './LinkListToolbar.vue'
import type { LinkOrder, LinkSort, LinkStatusFilter, OwnedFilter } from '@/composables/useLinks'
import type { ShortLink } from '@/lib/links'

defineProps<{
  links: ShortLink[]
  routeId?: string | null
  isLoading: boolean
  loadError: string
  hasFilters: boolean
  totalLinks: number
  firstShown: number
  lastShown: number
  totalPages: number
  copiedLinkId: number | null
  selectedIds: number[]
  selectedCount: number
  allOnPageSelected: boolean
}>()

const page = defineModel<number>('page', { required: true })
const search = defineModel<string>('search', { required: true })
const status = defineModel<LinkStatusFilter>('status', { required: true })
const sort = defineModel<LinkSort>('sort', { required: true })
const order = defineModel<LinkOrder>('order', { required: true })
const tag = defineModel<number | null>('tag', { required: true })
const folder = defineModel<OwnedFilter>('folder', { required: true })
const domain = defineModel<OwnedFilter>('domain', { required: true })

defineEmits<{
  copy: [link: ShortLink]
  edit: [link: ShortLink]
  qr: [link: ShortLink]
  analytics: [link: ShortLink]
  remove: [link: ShortLink]
  toggleActive: [link: ShortLink]
  toggleSelected: [link: ShortLink]
  toggleSelectAll: []
  clearSelection: []
  deleteSelected: []
  clearFilters: []
  import: []
}>()
</script>

<template>
  <Card
    class="relative bg-neutral-900/40 border-neutral-800/80 backdrop-blur-xl rounded-2xl shadow-xl overflow-hidden"
  >
    <CardHeader class="border-b border-neutral-800/40">
      <CardTitle class="text-lg font-bold text-neutral-100 flex items-center gap-2">
        <Link2 class="w-5 h-5 text-emerald-400" />
        Your Shortened Links
      </CardTitle>
      <CardDescription class="text-neutral-400">
        Manage, edit metadata, and view link performance.
      </CardDescription>
      <Button
        variant="outline"
        size="sm"
        class="absolute right-6 top-6 border-neutral-800 bg-neutral-950 text-neutral-300 hover:text-emerald-400 hover:border-emerald-500/20 rounded-lg text-xs gap-1.5"
        @click="$emit('import')"
      >
        <Upload class="w-3.5 h-3.5" /> Import CSV
      </Button>
    </CardHeader>
    <CardContent class="p-5 space-y-5">
      <LinkListToolbar
        v-model:search="search"
        v-model:status="status"
        v-model:sort="sort"
        v-model:order="order"
        v-model:tag="tag"
        v-model:folder="folder"
        v-model:domain="domain"
      />

      <!-- Only shown while something is selected, so the destructive action is
           never sitting next to the list waiting to be mis-clicked. -->
      <div
        v-if="selectedCount > 0"
        class="flex flex-wrap items-center justify-between gap-3 bg-emerald-950/10 border border-emerald-500/20 rounded-xl px-4 py-2.5"
      >
        <span class="text-xs text-emerald-400 font-semibold">
          {{ selectedCount }} link{{ selectedCount === 1 ? '' : 's' }} selected
        </span>
        <div class="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            class="text-xs text-neutral-400 hover:text-neutral-200 hover:bg-neutral-800 rounded-lg"
            @click="$emit('clearSelection')"
          >
            Clear
          </Button>
          <Button
            size="sm"
            class="bg-rose-600 hover:bg-rose-500 text-white font-semibold rounded-lg text-xs gap-1.5"
            @click="$emit('deleteSelected')"
          >
            <Trash2 class="w-3.5 h-3.5" /> Delete selected
          </Button>
        </div>
      </div>

      <div v-if="links.length > 0" class="flex items-center">
        <Button
          variant="ghost"
          size="sm"
          class="text-xs text-neutral-500 hover:text-emerald-400 hover:bg-neutral-800 rounded-lg gap-1.5 px-2"
          @click="$emit('toggleSelectAll')"
        >
          <CheckSquare class="w-3.5 h-3.5" />
          {{ allOnPageSelected ? 'Deselect all on this page' : 'Select all on this page' }}
        </Button>
      </div>

      <p
        v-if="loadError"
        class="text-rose-400 text-sm bg-rose-950/20 border border-rose-500/20 p-3 rounded-xl"
      >
        {{ loadError }}
      </p>

      <div
        v-if="isLoading && links.length === 0"
        class="flex flex-col items-center justify-center py-16 text-neutral-500 gap-3"
      >
        <div
          class="w-8 h-8 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin"
        ></div>
        <p class="text-sm">Loading links...</p>
      </div>

      <!-- An empty result under a filter is a different situation from having no
           links at all, and needs a different way out. -->
      <div
        v-else-if="links.length === 0 && hasFilters"
        class="flex flex-col items-center justify-center py-16 text-neutral-500"
      >
        <SearchX class="w-10 h-10 mb-3 text-neutral-700" />
        <p class="text-sm font-medium">No links match these filters</p>
        <Button
          variant="ghost"
          size="sm"
          class="mt-3 text-emerald-400 hover:bg-neutral-800 rounded-lg text-xs"
          @click="$emit('clearFilters')"
        >
          Clear filters
        </Button>
      </div>

      <div
        v-else-if="links.length === 0"
        class="flex flex-col items-center justify-center py-16 text-neutral-500"
      >
        <Link2 class="w-10 h-10 mb-3 text-neutral-700" />
        <p class="text-sm font-medium">No short links created yet</p>
        <p class="text-xs text-neutral-600 mt-1">Create one above to get started!</p>
      </div>

      <div v-else class="grid gap-4 grid-cols-1 md:grid-cols-2 xl:grid-cols-3">
        <LinkCard
          v-for="link in links"
          :key="link.id"
          :link="link"
          :route-id="routeId"
          :copied="copiedLinkId === link.id"
          :selected="selectedIds.includes(link.id)"
          @copy="$emit('copy', $event)"
          @toggle-selected="$emit('toggleSelected', $event)"
          @edit="$emit('edit', $event)"
          @qr="$emit('qr', $event)"
          @analytics="$emit('analytics', $event)"
          @remove="$emit('remove', $event)"
          @toggle-active="$emit('toggleActive', $event)"
        />
      </div>

      <div
        v-if="links.length > 0"
        class="flex items-center justify-between border-t border-neutral-800/30 pt-5"
      >
        <div class="text-xs text-neutral-500">
          Showing {{ firstShown }}–{{ lastShown }} of {{ totalLinks }} links
        </div>
        <div class="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            class="border-neutral-850 bg-neutral-900 text-neutral-300 hover:bg-neutral-800 hover:text-white rounded-lg text-xs gap-1"
            :disabled="page === 1"
            @click="page--"
          >
            <ChevronLeft class="w-3.5 h-3.5" /> Prev
          </Button>
          <span class="text-xs text-neutral-500 px-2 tabular-nums">
            {{ page }} / {{ totalPages || 1 }}
          </span>
          <Button
            variant="outline"
            size="sm"
            class="border-neutral-850 bg-neutral-900 text-neutral-300 hover:bg-neutral-800 hover:text-white rounded-lg text-xs gap-1"
            :disabled="page === totalPages || totalPages === 0"
            @click="page++"
          >
            Next <ChevronRight class="w-3.5 h-3.5" />
          </Button>
        </div>
      </div>
    </CardContent>
  </Card>
</template>
