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
import { TriangleAlert } from '@lucide/vue'
import { api } from '@/lib/api'
import { useAuthStore } from '@/stores/auth'

const open = defineModel<boolean>('open', { required: true })

const authStore = useAuthStore()

const routeId = ref(authStore.user?.route_id ?? '')
const isSaving = ref(false)
const errorMsg = ref('')
const successMsg = ref(false)
const showConfirm = ref(false)

// The route ID is always lowercase and never carries the @ the UI displays.
watch(routeId, (value) => {
  const normalized = value.replace(/^@+/, '').toLowerCase()
  if (normalized !== value) routeId.value = normalized
})

watch(open, (isOpen) => {
  if (isOpen) {
    routeId.value = authStore.user?.route_id ?? ''
    errorMsg.value = ''
    successMsg.value = false
  }
})

function requestSave() {
  if (!routeId.value) return

  // Changing an existing route ID breaks every link already shared under it,
  // so that case gets a confirmation; claiming a first one does not.
  if (authStore.user?.route_id) {
    showConfirm.value = true
    return
  }
  save()
}

async function save() {
  isSaving.value = true
  errorMsg.value = ''
  successMsg.value = false
  try {
    const res = await api.put('/auth/profile', { route_id: routeId.value })
    authStore.updateRouteID(res.route_id)
    routeId.value = res.route_id
    successMsg.value = true
    showConfirm.value = false
    setTimeout(() => (successMsg.value = false), 3000)
  } catch (err) {
    errorMsg.value = err instanceof Error ? err.message : 'Failed to update custom route ID'
    showConfirm.value = false
  } finally {
    isSaving.value = false
  }
}
</script>

<template>
  <Dialog v-model:open="open">
    <DialogContent class="bg-neutral-900 border-neutral-800 text-neutral-100 rounded-2xl max-w-md">
      <DialogHeader>
        <DialogTitle class="text-xl font-bold">Custom Branded Link Space</DialogTitle>
        <DialogDescription class="text-neutral-400">
          Set your unique route identifier. Your short links will begin with
          <code>/@your_id/</code>.
        </DialogDescription>
      </DialogHeader>
      <div class="space-y-4 py-4">
        <div class="space-y-2">
          <label class="text-xs font-semibold text-neutral-400 uppercase tracking-wider">
            Your Route ID
          </label>
          <div class="flex items-center">
            <span
              class="bg-neutral-850 px-3 py-2 text-sm border border-r-0 border-neutral-800 rounded-l-xl text-neutral-400 font-semibold font-mono select-none h-10 flex items-center"
            >
              @
            </span>
            <Input
              v-model="routeId"
              placeholder="john_doe"
              class="bg-neutral-950 border-neutral-800 focus-visible:ring-emerald-500/50 rounded-l-none rounded-r-xl flex-1"
              @keyup.enter="requestSave"
            />
          </div>
          <span class="text-xs text-neutral-500 block">
            Only lowercase letters, numbers, underscores, and hyphens. 3–30 characters.
          </span>
        </div>

        <div
          v-if="errorMsg"
          class="text-rose-400 text-sm bg-rose-950/20 border border-rose-500/20 p-3 rounded-xl"
        >
          {{ errorMsg }}
        </div>

        <div
          v-if="successMsg"
          class="text-emerald-400 text-sm bg-emerald-950/20 border border-emerald-500/20 p-3 rounded-xl"
        >
          Branded Route ID updated successfully!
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
          :disabled="isSaving || !routeId"
          class="bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-neutral-950 font-bold rounded-xl px-6 transition-all duration-300"
          @click="requestSave"
        >
          {{ isSaving ? 'Saving...' : 'Save Changes' }}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>

  <Dialog v-model:open="showConfirm">
    <DialogContent class="bg-neutral-900 border-neutral-800 text-neutral-100 rounded-2xl max-w-md">
      <DialogHeader>
        <div class="flex items-start gap-3">
          <TriangleAlert class="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          <div>
            <DialogTitle class="text-xl font-bold leading-snug">
              Are you sure you want to change your Route ID?
            </DialogTitle>
            <DialogDescription class="text-neutral-400 mt-1">
              This is a destructive action. Please read carefully.
            </DialogDescription>
          </div>
        </div>
      </DialogHeader>

      <div class="space-y-3 py-2">
        <div class="bg-amber-950/20 border border-amber-500/20 rounded-xl p-4 space-y-2">
          <p class="text-amber-300 text-sm font-semibold">⚠ What will happen:</p>
          <ul class="text-neutral-300 text-sm space-y-1.5 list-disc list-inside">
            <li>
              All existing links under
              <code class="text-amber-400">/@{{ authStore.user?.route_id }}/</code> will become
              <strong>unreachable immediately</strong>
            </li>
            <li>Anyone who saved or shared those links will get a 404 error</li>
            <li>
              Another user could claim
              <code class="text-amber-400">@{{ authStore.user?.route_id }}</code> after you leave it
            </li>
            <li>
              Your links themselves are <strong>not deleted</strong> — they will be accessible under
              your new Route ID
            </li>
          </ul>
        </div>
        <p class="text-neutral-500 text-xs">
          Changing from <code class="text-neutral-400">@{{ authStore.user?.route_id }}</code> to
          <code class="text-emerald-400">@{{ routeId }}</code>
        </p>
      </div>

      <DialogFooter class="gap-2">
        <Button
          variant="ghost"
          class="hover:bg-neutral-800 rounded-xl text-neutral-400"
          :disabled="isSaving"
          @click="showConfirm = false"
        >
          Cancel
        </Button>
        <Button
          :disabled="isSaving"
          class="bg-amber-500 hover:bg-amber-400 text-neutral-950 font-bold rounded-xl px-6 transition-all duration-300"
          @click="save"
        >
          {{ isSaving ? 'Updating...' : 'Yes, Change Route ID' }}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
