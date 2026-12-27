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
import LinkFeatureToggles from './LinkFeatureToggles.vue'
import LinkOptionFields from './LinkOptionFields.vue'
import LinkOrganizeFields from './LinkOrganizeFields.vue'
import { useImageUpload } from '@/composables/useImageUpload'
import { emptyLinkForm, linkToForm, type LinkForm, type ShortLink } from '@/lib/links'

const props = withDefaults(
  defineProps<{
    link: ShortLink | null
    save: (id: number, form: LinkForm) => Promise<void>
    routeId?: string | null
  }>(),
  { routeId: null },
)

const open = defineModel<boolean>('open', { required: true })

const form = ref<LinkForm>(emptyLinkForm())
const isSaving = ref(false)
const editError = ref('')

const { uploadImage, uploadError } = useImageUpload()

// Reload the form whenever a different link is opened, so a previous edit never
// leaks into the next one.
watch(
  () => props.link,
  (link) => {
    form.value = link ? linkToForm(link) : emptyLinkForm()
    editError.value = ''
  },
  { immediate: true },
)

async function handleUpload(event: Event) {
  const url = await uploadImage(event)
  if (url) form.value.ogImage = url
  else if (uploadError.value) editError.value = uploadError.value
}

async function submit() {
  if (!props.link) return
  if (!form.value.originalUrl.trim()) {
    editError.value = 'Destination URL is required.'
    return
  }

  isSaving.value = true
  editError.value = ''
  try {
    await props.save(props.link.id, form.value)
    open.value = false
  } catch (err) {
    editError.value = err instanceof Error ? err.message : 'Failed to update short URL.'
  } finally {
    isSaving.value = false
  }
}
</script>

<template>
  <Dialog v-model:open="open">
    <DialogContent class="bg-neutral-900 border-neutral-800 text-neutral-100 rounded-2xl max-w-lg">
      <DialogHeader>
        <DialogTitle class="text-xl font-bold">Edit Link Settings</DialogTitle>
        <DialogDescription class="text-neutral-400">
          Change where this link points and how it behaves. The short URL itself stays the same.
        </DialogDescription>
      </DialogHeader>

      <div class="space-y-4 py-4 max-h-[60vh] overflow-y-auto pr-1">
        <div class="space-y-2">
          <label class="text-xs font-semibold text-neutral-400 uppercase tracking-wider">
            Destination URL
          </label>
          <Input
            v-model="form.originalUrl"
            placeholder="https://example.com/very-long-path..."
            class="bg-neutral-950 border-neutral-800 focus-visible:ring-emerald-500/50 rounded-xl"
          />
          <span class="text-xs text-neutral-500 block">
            Anyone who already has this short link will be sent to the new destination.
          </span>
        </div>

        <div class="pt-2 border-t border-neutral-800/30">
          <LinkOrganizeFields v-model="form" :route-id="routeId" />
        </div>

        <LinkFeatureToggles v-model="form" />

        <div class="pt-2 border-t border-neutral-800/30">
          <LinkOptionFields v-model="form" mode="edit" @upload-image="handleUpload" />
        </div>

        <div
          v-if="editError"
          class="text-rose-400 text-sm bg-rose-950/20 border border-rose-500/20 p-3 rounded-xl"
        >
          {{ editError }}
        </div>
      </div>

      <DialogFooter>
        <Button
          variant="ghost"
          class="hover:bg-neutral-800 rounded-xl text-neutral-400"
          @click="open = false"
        >
          Cancel
        </Button>
        <Button
          :disabled="isSaving"
          class="bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-neutral-950 font-bold rounded-xl px-6 transition-all duration-300"
          @click="submit"
        >
          {{ isSaving ? 'Saving...' : 'Update Settings' }}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
