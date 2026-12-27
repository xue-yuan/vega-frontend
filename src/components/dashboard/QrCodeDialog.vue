<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import QRCode from 'qrcode'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { QrCode } from '@lucide/vue'
import { linkUrl, type ShortLink } from '@/lib/links'

const props = defineProps<{
  link: ShortLink | null
  routeId?: string | null
}>()

const open = defineModel<boolean>('open', { required: true })

const fgColor = ref('#10b981')
const bgColor = ref('#09090b')
const canvas = ref<HTMLCanvasElement | null>(null)
const renderError = ref('')

// Encodes the link's real URL. Hardcoding the anonymous /r/ prefix produced a
// QR code that 404s for anyone with a route ID.
const url = computed(() => (props.link ? linkUrl(props.link, props.routeId) : ''))

async function render() {
  if (!canvas.value || !url.value) return

  renderError.value = ''
  try {
    await QRCode.toCanvas(canvas.value, url.value, {
      width: 256,
      margin: 2,
      color: { dark: fgColor.value, light: bgColor.value },
    })
  } catch (err) {
    renderError.value = err instanceof Error ? err.message : 'Failed to generate QR code'
  }
}

watch([open, url, fgColor, bgColor], async () => {
  if (!open.value) return
  await nextTick()
  render()
})

function download() {
  if (!canvas.value || !props.link) return
  const anchor = document.createElement('a')
  anchor.href = canvas.value.toDataURL('image/png')
  anchor.download = `qrcode_${props.link.hash}.png`
  anchor.click()
}
</script>

<template>
  <Dialog v-model:open="open">
    <DialogContent
      class="bg-neutral-900 border border-neutral-800 text-neutral-100 max-w-md rounded-3xl p-6 shadow-2xl"
    >
      <DialogHeader class="text-center space-y-2">
        <DialogTitle class="text-xl font-bold flex items-center justify-center gap-2">
          <QrCode class="w-5 h-5 text-emerald-400" />
          QR Code Generator
        </DialogTitle>
        <DialogDescription class="text-neutral-400 text-sm">
          Scan or download a high-quality QR code for this short link.
        </DialogDescription>
      </DialogHeader>

      <div class="flex flex-col items-center justify-center py-6 space-y-6">
        <div
          class="bg-white p-4 rounded-2xl shadow-xl flex items-center justify-center border border-neutral-800/40"
        >
          <canvas ref="canvas" class="w-48 h-48"></canvas>
        </div>

        <p v-if="renderError" class="text-rose-400 text-xs text-center">{{ renderError }}</p>

        <div v-if="link" class="text-center space-y-1">
          <span class="text-xs text-neutral-500 font-semibold uppercase tracking-wider block">
            Short Link
          </span>
          <span class="text-emerald-400 font-semibold select-all break-all text-sm">
            {{ url }}
          </span>
        </div>

        <div class="w-full grid grid-cols-2 gap-4 pt-2 border-t border-neutral-800/50">
          <div class="space-y-1">
            <label class="text-xs font-bold text-neutral-400 uppercase tracking-wider block">
              Foreground
            </label>
            <div class="flex items-center gap-2">
              <input
                v-model="fgColor"
                type="color"
                class="bg-transparent border border-neutral-800 rounded-lg cursor-pointer h-8 w-8"
              />
              <span class="text-xs font-mono text-neutral-300">{{ fgColor }}</span>
            </div>
          </div>

          <div class="space-y-1">
            <label class="text-xs font-bold text-neutral-400 uppercase tracking-wider block">
              Background
            </label>
            <div class="flex items-center gap-2">
              <input
                v-model="bgColor"
                type="color"
                class="bg-transparent border border-neutral-800 rounded-lg cursor-pointer h-8 w-8"
              />
              <span class="text-xs font-mono text-neutral-300">{{ bgColor }}</span>
            </div>
          </div>
        </div>
      </div>

      <DialogFooter class="grid grid-cols-2 gap-3 mt-4 pt-4 border-t border-neutral-800/50">
        <Button
          variant="ghost"
          class="hover:bg-neutral-850 text-neutral-400 hover:text-neutral-200 rounded-xl"
          @click="open = false"
        >
          Close
        </Button>
        <Button
          class="bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-neutral-950 font-bold rounded-xl"
          @click="download"
        >
          Download PNG
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
