<script setup lang="ts">
import { computed, ref } from 'vue'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Plus } from '@lucide/vue'
import LinkFeatureToggles from './LinkFeatureToggles.vue'
import LinkOptionFields from './LinkOptionFields.vue'
import LinkOrganizeFields from './LinkOrganizeFields.vue'
import { useImageUpload } from '@/composables/useImageUpload'
import { useTaxonomy } from '@/composables/useTaxonomy'
import { emptyLinkForm, type LinkForm } from '@/lib/links'

const props = defineProps<{
  routeId?: string | null
  create: (form: LinkForm) => Promise<void>
}>()

const form = ref<LinkForm>(emptyLinkForm())
const isCreating = ref(false)
const createError = ref('')

const { uploadImage, uploadError } = useImageUpload()

const { domains } = useTaxonomy()

// The prefix has to follow the domain picker: a link on a custom domain is
// served from that host's root, not from /@route.
const pathPrefix = computed(() => {
  const domain = domains.value.find((candidate) => candidate.id === form.value.domainId)
  if (domain) return `${domain.domain}/`
  return `/${props.routeId ? `@${props.routeId}` : 'r'}/`
})

// Mirrors the backend's customHashRegex so a bad path is caught before the
// round-trip. The server remains the authority.
const CUSTOM_HASH_PATTERN = /^[A-Za-z0-9_-]{1,64}$/

async function handleUpload(event: Event) {
  const url = await uploadImage(event)
  if (url) form.value.ogImage = url
  else if (uploadError.value) createError.value = uploadError.value
}

async function submit() {
  if (!form.value.originalUrl.trim()) return

  const customHash = form.value.customHash.trim()
  if (customHash && !CUSTOM_HASH_PATTERN.test(customHash)) {
    createError.value =
      'Custom path may only contain letters, numbers, hyphens and underscores (max 64 characters).'
    return
  }

  isCreating.value = true
  createError.value = ''
  try {
    await props.create(form.value)
    form.value = emptyLinkForm()
  } catch (err) {
    createError.value = err instanceof Error ? err.message : 'Failed to create short URL.'
  } finally {
    isCreating.value = false
  }
}
</script>

<template>
  <Card class="bg-neutral-900/40 border-neutral-800/80 backdrop-blur-xl rounded-2xl shadow-xl">
    <CardHeader>
      <CardTitle class="text-lg font-bold text-neutral-100 flex items-center gap-2">
        <Plus class="w-5 h-5 text-emerald-400" />
        Shorten a URL
      </CardTitle>
      <CardDescription class="text-neutral-400">
        Generate clean, branded, and protected short URLs.
      </CardDescription>
    </CardHeader>
    <CardContent class="space-y-4">
      <div class="space-y-2">
        <label class="text-xs font-semibold text-neutral-400 uppercase tracking-wider">
          Destination URL
        </label>
        <Input
          v-model="form.originalUrl"
          placeholder="https://example.com/very-long-path..."
          class="bg-neutral-950 border-neutral-800 focus-visible:ring-emerald-500/50 rounded-xl"
          @keyup.enter="submit"
        />
      </div>

      <div class="space-y-2">
        <div class="flex justify-between items-center">
          <label class="text-xs font-semibold text-neutral-400 uppercase tracking-wider">
            Custom Link Path
          </label>
          <span class="text-xs text-neutral-500 font-medium">Letters, numbers, - and _</span>
        </div>
        <div class="flex items-center">
          <span
            class="bg-neutral-850 px-3 py-2 text-xs border border-r-0 border-neutral-800 rounded-l-xl text-neutral-400 font-semibold font-mono truncate max-w-[150px]"
          >
            {{ pathPrefix }}
          </span>
          <Input
            v-model="form.customHash"
            placeholder="summer-sale"
            class="bg-neutral-950 border-neutral-800 focus-visible:ring-emerald-500/50 rounded-r-xl rounded-l-none flex-1"
          />
        </div>
      </div>

      <div class="pt-2 border-t border-neutral-800/30">
        <LinkOrganizeFields v-model="form" :route-id="routeId" />
      </div>

      <LinkFeatureToggles v-model="form" />

      <div class="pt-2 border-t border-neutral-800/30">
        <LinkOptionFields v-model="form" mode="create" @upload-image="handleUpload" />
      </div>

      <Button
        :disabled="isCreating || !form.originalUrl.trim()"
        class="w-full bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-neutral-950 font-bold rounded-xl py-6 transition-all duration-300 shadow-lg shadow-emerald-500/10 hover:shadow-emerald-500/20"
        @click="submit"
      >
        {{ isCreating ? 'Creating...' : 'Shorten URL' }}
      </Button>

      <p v-if="createError" class="text-rose-400 text-sm text-center">{{ createError }}</p>
    </CardContent>
  </Card>
</template>
