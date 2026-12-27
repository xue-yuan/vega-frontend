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
import { AlertTriangle, Download, ShieldCheck } from '@lucide/vue'
import { api, apiRequest } from '@/lib/api'
import { useAuthStore } from '@/stores/auth'

const open = defineModel<boolean>('open', { required: true })

const emit = defineEmits<{ deleted: [] }>()

const authStore = useAuthStore()

const CONFIRMATION = 'DELETE'

const isExporting = ref(false)
const isDeleting = ref(false)
const confirmation = ref('')
const error = ref('')

watch(open, (isOpen) => {
  if (!isOpen) return
  confirmation.value = ''
  error.value = ''
})

async function exportData() {
  isExporting.value = true
  error.value = ''
  try {
    await api.download('/account/export', 'vega-account-export.json')
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Failed to export your data.'
  } finally {
    isExporting.value = false
  }
}

async function deleteAccount() {
  if (confirmation.value.trim() !== CONFIRMATION) return
  if (
    !confirm(
      'This permanently deletes your account, every link you own, and all of their analytics. It cannot be undone.',
    )
  ) {
    return
  }

  isDeleting.value = true
  error.value = ''
  try {
    await apiRequest('/account', { method: 'DELETE', json: { confirm: CONFIRMATION } })
    // The account is gone, so the token is dead too — clear locally rather than
    // calling logout, which would try to revoke against a user that no longer
    // exists.
    authStore.clearSession()
    open.value = false
    emit('deleted')
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Failed to delete your account.'
  } finally {
    isDeleting.value = false
  }
}
</script>

<template>
  <Dialog v-model:open="open">
    <DialogContent class="bg-neutral-900 border-neutral-800 text-neutral-100 rounded-2xl max-w-lg">
      <DialogHeader>
        <DialogTitle class="text-xl font-bold flex items-center gap-2">
          <ShieldCheck class="w-5 h-5 text-emerald-400" /> Your Data
        </DialogTitle>
        <DialogDescription class="text-neutral-400">
          Take a copy of everything this account holds, or erase it entirely.
        </DialogDescription>
      </DialogHeader>

      <div class="space-y-5 py-2">
        <p
          v-if="error"
          class="text-rose-400 text-sm bg-rose-950/20 border border-rose-500/20 p-3 rounded-xl"
        >
          {{ error }}
        </p>

        <section class="space-y-2">
          <div class="text-xs font-bold text-emerald-400 uppercase tracking-wider">Export</div>
          <p class="text-sm text-neutral-400">
            One JSON file with your profile, every link and its rules, your tags, folders, custom
            domains and uploads.
          </p>
          <Button
            :disabled="isExporting"
            variant="outline"
            class="border-neutral-800 bg-neutral-950 text-neutral-300 hover:text-emerald-400 hover:border-emerald-500/20 rounded-xl gap-2"
            @click="exportData"
          >
            <Download class="w-4 h-4" />
            {{ isExporting ? 'Preparing...' : 'Download my data' }}
          </Button>
        </section>

        <section class="space-y-3 border-t border-neutral-800/50 pt-5">
          <div
            class="text-xs font-bold text-rose-400 uppercase tracking-wider flex items-center gap-2"
          >
            <AlertTriangle class="w-3.5 h-3.5" /> Delete account
          </div>
          <p class="text-sm text-neutral-400">
            Erases your profile, every link you own and all of their analytics. Your short URLs stop
            resolving immediately. This cannot be undone.
          </p>
          <div class="space-y-2">
            <label class="text-[11px] font-semibold text-neutral-400">
              Type <span class="text-rose-400 font-mono">{{ CONFIRMATION }}</span> to confirm
            </label>
            <Input
              v-model="confirmation"
              :placeholder="CONFIRMATION"
              class="bg-neutral-950 border-neutral-800 focus-visible:ring-rose-500/50 rounded-xl"
            />
          </div>
          <Button
            :disabled="isDeleting || confirmation.trim() !== CONFIRMATION"
            class="w-full bg-rose-600 hover:bg-rose-500 disabled:bg-neutral-800 disabled:text-neutral-600 text-white font-bold rounded-xl"
            @click="deleteAccount"
          >
            {{ isDeleting ? 'Deleting...' : 'Delete my account permanently' }}
          </Button>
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
