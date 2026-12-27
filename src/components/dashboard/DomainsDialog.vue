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
import { CheckCircle2, Clock, Copy, Globe2, Plus, RefreshCw, Trash2 } from '@lucide/vue'
import { useTaxonomy } from '@/composables/useTaxonomy'
import { domainsApi, isVerified, type CustomDomain } from '@/lib/organize'

const open = defineModel<boolean>('open', { required: true })

const { domains, refresh, ensureLoaded } = useTaxonomy()

const newDomain = ref('')
const isSaving = ref(false)
const verifyingId = ref<number | null>(null)
const error = ref('')
const notice = ref('')
const copiedId = ref<number | null>(null)

watch(open, (isOpen) => {
  if (!isOpen) return
  error.value = ''
  notice.value = ''
  newDomain.value = ''
  void ensureLoaded()
})

async function addDomain() {
  const domain = newDomain.value.trim()
  if (!domain) return

  isSaving.value = true
  error.value = ''
  notice.value = ''
  try {
    await domainsApi.create(domain)
    newDomain.value = ''
    await refresh()
    notice.value = 'Domain added. Add the TXT record below, then verify.'
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Failed to add the domain.'
  } finally {
    isSaving.value = false
  }
}

async function verify(domain: CustomDomain) {
  verifyingId.value = domain.id
  error.value = ''
  notice.value = ''
  try {
    await domainsApi.verify(domain.id)
    await refresh()
    notice.value = `${domain.domain} is verified and now serving links.`
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Verification failed.'
  } finally {
    verifyingId.value = null
  }
}

async function remove(domain: CustomDomain) {
  const count = domain.link_count ?? 0
  const warning = count
    ? `\n\n${count} link${count === 1 ? '' : 's'} will move back to your default route and stop resolving at ${domain.domain}.`
    : ''
  if (!confirm(`Remove ${domain.domain}?${warning}`)) return

  error.value = ''
  notice.value = ''
  try {
    await domainsApi.remove(domain.id)
    await refresh()
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Failed to remove the domain.'
  }
}

async function copyToken(domain: CustomDomain) {
  try {
    await navigator.clipboard.writeText(domain.verification_token)
    copiedId.value = domain.id
    setTimeout(() => (copiedId.value = null), 2000)
  } catch {
    error.value = 'Could not copy to the clipboard.'
  }
}
</script>

<template>
  <Dialog v-model:open="open">
    <DialogContent class="bg-neutral-900 border-neutral-800 text-neutral-100 rounded-2xl max-w-2xl">
      <DialogHeader>
        <DialogTitle class="text-xl font-bold flex items-center gap-2">
          <Globe2 class="w-5 h-5 text-emerald-400" /> Custom Domains
        </DialogTitle>
        <DialogDescription class="text-neutral-400">
          Serve links from your own host — <code class="text-emerald-400">go.acme.com/spring</code>
          instead of the shared route. Point the host at this service, then prove you own it with a
          DNS record.
        </DialogDescription>
      </DialogHeader>

      <div class="space-y-4 py-2 max-h-[60vh] overflow-y-auto pr-1">
        <div class="flex gap-2">
          <Input
            v-model="newDomain"
            placeholder="go.example.com"
            class="bg-neutral-950 border-neutral-800 focus-visible:ring-emerald-500/50 rounded-xl flex-1"
            @keyup.enter="addDomain"
          />
          <Button
            :disabled="isSaving || !newDomain.trim()"
            class="bg-emerald-500 hover:bg-emerald-400 text-neutral-950 font-bold rounded-xl gap-1.5 shrink-0"
            @click="addDomain"
          >
            <Plus class="w-4 h-4" /> Add
          </Button>
        </div>

        <p
          v-if="error"
          class="text-rose-400 text-sm bg-rose-950/20 border border-rose-500/20 p-3 rounded-xl"
        >
          {{ error }}
        </p>
        <p
          v-if="notice"
          class="text-emerald-400 text-sm bg-emerald-950/20 border border-emerald-500/20 p-3 rounded-xl"
        >
          {{ notice }}
        </p>

        <div v-if="domains.length === 0" class="text-center py-10 text-neutral-500">
          <Globe2 class="w-9 h-9 mx-auto mb-3 text-neutral-700" />
          <p class="text-sm font-medium">No custom domains yet</p>
        </div>

        <div
          v-for="domain in domains"
          :key="domain.id"
          class="bg-neutral-950/50 border border-neutral-850 rounded-xl p-4 space-y-3"
        >
          <div class="flex items-center justify-between gap-3">
            <div class="min-w-0">
              <div class="font-bold text-sm text-neutral-100 truncate">{{ domain.domain }}</div>
              <div class="text-[11px] text-neutral-500">
                {{ domain.link_count ?? 0 }} link{{ (domain.link_count ?? 0) === 1 ? '' : 's' }}
              </div>
            </div>
            <div class="flex items-center gap-2 shrink-0">
              <span
                v-if="isVerified(domain)"
                class="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded-full text-[10px] font-semibold flex items-center gap-1"
              >
                <CheckCircle2 class="w-2.5 h-2.5" /> Verified
              </span>
              <span
                v-else
                class="bg-amber-500/10 text-amber-400 border border-amber-500/20 px-2 py-0.5 rounded-full text-[10px] font-semibold flex items-center gap-1"
              >
                <Clock class="w-2.5 h-2.5" /> Pending
              </span>
              <Button
                size="icon"
                variant="ghost"
                class="h-8 w-8 text-neutral-500 hover:text-rose-400 hover:bg-neutral-800 rounded-lg"
                title="Remove domain"
                @click="remove(domain)"
              >
                <Trash2 class="w-3.5 h-3.5" />
              </Button>
            </div>
          </div>

          <!-- The challenge stays visible after verification: it is what a
               re-check would look for if the record is ever removed. -->
          <div class="space-y-2 border-t border-neutral-800/50 pt-3">
            <div class="text-[11px] font-semibold text-neutral-400 uppercase tracking-wider">
              DNS records
            </div>
            <div class="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5 text-[11px]">
              <span class="text-neutral-500">CNAME</span>
              <code class="text-neutral-300 break-all">{{ domain.domain }} → this service</code>
              <span class="text-neutral-500">TXT</span>
              <code class="text-neutral-300 break-all">{{ domain.verification_host }}</code>
              <span class="text-neutral-500">Value</span>
              <button
                type="button"
                class="text-left text-emerald-300/90 break-all hover:text-emerald-300 flex items-start gap-1.5"
                @click="copyToken(domain)"
              >
                <code>{{ domain.verification_token }}</code>
                <Copy v-if="copiedId !== domain.id" class="w-3 h-3 shrink-0 mt-0.5 opacity-60" />
                <CheckCircle2 v-else class="w-3 h-3 shrink-0 mt-0.5" />
              </button>
            </div>

            <Button
              v-if="!isVerified(domain)"
              size="sm"
              variant="outline"
              :disabled="verifyingId === domain.id"
              class="w-full border-neutral-800 bg-neutral-900 text-neutral-300 hover:text-emerald-400 hover:border-emerald-500/20 rounded-lg text-xs gap-1.5"
              @click="verify(domain)"
            >
              <RefreshCw
                class="w-3.5 h-3.5"
                :class="{ 'animate-spin': verifyingId === domain.id }"
              />
              {{ verifyingId === domain.id ? 'Checking DNS...' : 'Verify now' }}
            </Button>
          </div>
        </div>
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
