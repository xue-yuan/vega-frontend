<script setup lang="ts">
import { ref, watch } from 'vue'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { FolderOpen, Plus, Tag as TagIcon, Trash2 } from '@lucide/vue'
import { useTaxonomy } from '@/composables/useTaxonomy'
import {
  foldersApi,
  tagColorClass,
  tagsApi,
  TAG_COLORS,
  type Folder,
  type Tag,
  type TagColor,
} from '@/lib/organize'

const open = defineModel<boolean>('open', { required: true })

const { tags, folders, refresh, ensureLoaded } = useTaxonomy()

const newTagName = ref('')
const newTagColor = ref<TagColor>('emerald')
const newFolderName = ref('')
const error = ref('')

watch(open, (isOpen) => {
  if (!isOpen) return
  error.value = ''
  newTagName.value = ''
  newFolderName.value = ''
  void ensureLoaded()
})

async function run(action: () => Promise<unknown>, fallback: string) {
  error.value = ''
  try {
    await action()
    await refresh()
  } catch (err) {
    error.value = err instanceof Error ? err.message : fallback
  }
}

function addTag() {
  const name = newTagName.value.trim()
  if (!name) return

  void run(async () => {
    await tagsApi.create(name, newTagColor.value)
    newTagName.value = ''
  }, 'Failed to create the tag.')
}

function addFolder() {
  const name = newFolderName.value.trim()
  if (!name) return

  void run(async () => {
    await foldersApi.create(name)
    newFolderName.value = ''
  }, 'Failed to create the folder.')
}

function removeTag(tag: Tag) {
  const count = tag.link_count ?? 0
  const warning = count ? ` It will be removed from ${count} link${count === 1 ? '' : 's'}.` : ''
  if (!confirm(`Delete the tag "${tag.name}"?${warning}`)) return

  void run(() => tagsApi.remove(tag.id), 'Failed to delete the tag.')
}

function removeFolder(folder: Folder) {
  const count = folder.link_count ?? 0
  // Worth saying explicitly: deleting a folder is not a way to delete links.
  const warning = count
    ? ` The ${count} link${count === 1 ? '' : 's'} inside will become unfiled, not deleted.`
    : ''
  if (!confirm(`Delete the folder "${folder.name}"?${warning}`)) return

  void run(() => foldersApi.remove(folder.id), 'Failed to delete the folder.')
}

function cycleColor(tag: Tag) {
  const current = TAG_COLORS.indexOf(tag.color)
  const next = TAG_COLORS[(current + 1) % TAG_COLORS.length] ?? TAG_COLORS[0]
  void run(() => tagsApi.update(tag.id, tag.name, next), 'Failed to update the tag.')
}
</script>

<template>
  <Dialog v-model:open="open">
    <DialogContent class="bg-neutral-900 border-neutral-800 text-neutral-100 rounded-2xl max-w-lg">
      <DialogHeader>
        <DialogTitle class="text-xl font-bold">Tags &amp; Folders</DialogTitle>
        <DialogDescription class="text-neutral-400">
          A link sits in one folder and can carry any number of tags. Both filter the list.
        </DialogDescription>
      </DialogHeader>

      <div class="space-y-6 py-2 max-h-[60vh] overflow-y-auto pr-1">
        <p
          v-if="error"
          class="text-rose-400 text-sm bg-rose-950/20 border border-rose-500/20 p-3 rounded-xl"
        >
          {{ error }}
        </p>

        <section class="space-y-3">
          <div
            class="text-xs font-bold text-emerald-400 uppercase tracking-wider flex items-center gap-2"
          >
            <TagIcon class="w-3.5 h-3.5" /> Tags
          </div>

          <div class="flex gap-2">
            <Input
              v-model="newTagName"
              placeholder="launch"
              maxlength="40"
              class="bg-neutral-950 border-neutral-800 focus-visible:ring-emerald-500/50 rounded-xl flex-1"
              @keyup.enter="addTag"
            />
            <select
              v-model="newTagColor"
              class="bg-neutral-950 border border-neutral-800 text-neutral-300 text-xs rounded-xl h-10 px-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/50"
              aria-label="Tag colour"
            >
              <option v-for="color in TAG_COLORS" :key="color" :value="color">{{ color }}</option>
            </select>
            <Button
              :disabled="!newTagName.trim()"
              class="bg-emerald-500 hover:bg-emerald-400 text-neutral-950 font-bold rounded-xl shrink-0"
              @click="addTag"
            >
              <Plus class="w-4 h-4" />
            </Button>
          </div>

          <div v-if="tags.length" class="flex flex-wrap gap-1.5">
            <span
              v-for="tag in tags"
              :key="tag.id"
              :class="[
                'px-2.5 py-1 rounded-full text-[11px] font-semibold border flex items-center gap-1.5',
                tagColorClass(tag.color),
              ]"
            >
              <button
                type="button"
                title="Change colour"
                class="font-semibold"
                @click="cycleColor(tag)"
              >
                {{ tag.name }}
              </button>
              <span class="opacity-60">{{ tag.link_count ?? 0 }}</span>
              <button
                type="button"
                title="Delete tag"
                class="opacity-60 hover:opacity-100"
                @click="removeTag(tag)"
              >
                <Trash2 class="w-2.5 h-2.5" />
              </button>
            </span>
          </div>
          <p v-else class="text-xs text-neutral-600">No tags yet.</p>
        </section>

        <section class="space-y-3 border-t border-neutral-800/50 pt-5">
          <div
            class="text-xs font-bold text-emerald-400 uppercase tracking-wider flex items-center gap-2"
          >
            <FolderOpen class="w-3.5 h-3.5" /> Folders
          </div>

          <div class="flex gap-2">
            <Input
              v-model="newFolderName"
              placeholder="Q3 campaigns"
              maxlength="60"
              class="bg-neutral-950 border-neutral-800 focus-visible:ring-emerald-500/50 rounded-xl flex-1"
              @keyup.enter="addFolder"
            />
            <Button
              :disabled="!newFolderName.trim()"
              class="bg-emerald-500 hover:bg-emerald-400 text-neutral-950 font-bold rounded-xl shrink-0"
              @click="addFolder"
            >
              <Plus class="w-4 h-4" />
            </Button>
          </div>

          <div v-if="folders.length" class="space-y-1.5">
            <div
              v-for="folder in folders"
              :key="folder.id"
              class="flex items-center justify-between bg-neutral-950/50 border border-neutral-850 rounded-lg px-3 py-2"
            >
              <span class="text-sm text-neutral-200">{{ folder.name }}</span>
              <div class="flex items-center gap-2">
                <span class="text-[11px] text-neutral-500">
                  {{ folder.link_count ?? 0 }} link{{ (folder.link_count ?? 0) === 1 ? '' : 's' }}
                </span>
                <Button
                  size="icon"
                  variant="ghost"
                  class="h-7 w-7 text-neutral-500 hover:text-rose-400 hover:bg-neutral-800 rounded-lg"
                  title="Delete folder"
                  @click="removeFolder(folder)"
                >
                  <Trash2 class="w-3.5 h-3.5" />
                </Button>
              </div>
            </div>
          </div>
          <p v-else class="text-xs text-neutral-600">No folders yet.</p>
        </section>
      </div>

      <DialogFooter>
        <Button
          variant="ghost"
          class="hover:bg-neutral-800 rounded-xl text-neutral-400"
          @click="open = false"
        >
          Close
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
