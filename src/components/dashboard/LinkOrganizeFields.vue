<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { Check, FolderOpen, Globe2, Tag as TagIcon } from '@lucide/vue'
import { useTaxonomy } from '@/composables/useTaxonomy'
import { tagColorClass } from '@/lib/organize'
import type { LinkForm } from '@/lib/links'

/**
 * Where the link lives and what it is labelled with: the custom domain that
 * serves it, the folder it belongs to, and its tags. Shared by the create card
 * and the edit dialog, both of which drive the same LinkForm.
 */
const form = defineModel<LinkForm>({ required: true })

withDefaults(defineProps<{ routeId?: string | null }>(), { routeId: null })

const { tags, folders, ensureLoaded, verifiedDomains } = useTaxonomy()

onMounted(ensureLoaded)

const domains = computed(() => verifiedDomains())

const selectClass =
  'w-full bg-neutral-950 border border-neutral-800 text-neutral-300 text-sm rounded-xl h-10 px-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/50'

function toggleTag(id: number) {
  form.value.tagIds = form.value.tagIds.includes(id)
    ? form.value.tagIds.filter((tagId) => tagId !== id)
    : [...form.value.tagIds, id]
}

/** `<select>` values are strings; the form stores IDs or null. */
function toId(value: string): number | null {
  return value === '' ? null : Number(value)
}
</script>

<template>
  <div class="space-y-4">
    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <div class="space-y-1.5">
        <label
          class="text-[11px] font-semibold text-neutral-400 uppercase tracking-wider flex items-center gap-1.5"
        >
          <Globe2 class="w-3 h-3 text-emerald-400" /> Domain
        </label>
        <select
          :value="form.domainId === null ? '' : String(form.domainId)"
          :class="selectClass"
          aria-label="Serve this link from"
          @change="form.domainId = toId(($event.target as HTMLSelectElement).value)"
        >
          <option value="">{{ routeId ? `/@${routeId}/` : '/r/ (default)' }}</option>
          <option v-for="domain in domains" :key="domain.id" :value="String(domain.id)">
            {{ domain.domain }}
          </option>
        </select>
        <p v-if="domains.length === 0" class="text-[11px] text-neutral-600">
          Verify a custom domain to serve links from your own host.
        </p>
      </div>

      <div class="space-y-1.5">
        <label
          class="text-[11px] font-semibold text-neutral-400 uppercase tracking-wider flex items-center gap-1.5"
        >
          <FolderOpen class="w-3 h-3 text-emerald-400" /> Folder
        </label>
        <select
          :value="form.folderId === null ? '' : String(form.folderId)"
          :class="selectClass"
          aria-label="Folder"
          @change="form.folderId = toId(($event.target as HTMLSelectElement).value)"
        >
          <option value="">Unfiled</option>
          <option v-for="folder in folders" :key="folder.id" :value="String(folder.id)">
            {{ folder.name }}
          </option>
        </select>
      </div>
    </div>

    <div class="space-y-1.5">
      <label
        class="text-[11px] font-semibold text-neutral-400 uppercase tracking-wider flex items-center gap-1.5"
      >
        <TagIcon class="w-3 h-3 text-emerald-400" /> Tags
      </label>
      <div v-if="tags.length" class="flex flex-wrap gap-1.5">
        <button
          v-for="tag in tags"
          :key="tag.id"
          type="button"
          role="switch"
          :aria-checked="form.tagIds.includes(tag.id)"
          :class="[
            'px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-all flex items-center gap-1',
            form.tagIds.includes(tag.id)
              ? tagColorClass(tag.color)
              : 'bg-neutral-950 text-neutral-500 border-neutral-800 hover:text-neutral-300',
          ]"
          @click="toggleTag(tag.id)"
        >
          <Check v-if="form.tagIds.includes(tag.id)" class="w-2.5 h-2.5 stroke-[3]" />
          {{ tag.name }}
        </button>
      </div>
      <p v-else class="text-[11px] text-neutral-600">
        No tags yet. Create them from the Organize menu in the header.
      </p>
    </div>
  </div>
</template>
