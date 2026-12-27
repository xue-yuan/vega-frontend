<script setup lang="ts">
import { ref, watch } from 'vue'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { AlertTriangle, CheckCircle2, Download, Upload } from '@lucide/vue'
import type { ImportReport } from '@/composables/useLinks'

const props = defineProps<{
  importLinks: (file: File) => Promise<ImportReport>
}>()

const open = defineModel<boolean>('open', { required: true })

const file = ref<File | null>(null)
const isImporting = ref(false)
const importError = ref('')
const report = ref<ImportReport | null>(null)

// A dialog reopened after an import should start clean rather than showing the
// previous run's report.
watch(open, (isOpen) => {
  if (!isOpen) return
  file.value = null
  importError.value = ''
  report.value = null
})

const SAMPLE_CSV = `url,hash,title,tags,folder,expires_at
https://example.com/spring,spring,Spring sale,launch;paid,Q3,2026-12-31
https://example.com/blog,,,social,,
`

function pickFile(event: Event) {
  const input = event.target as HTMLInputElement
  file.value = input.files?.[0] ?? null
  importError.value = ''
  report.value = null
}

function downloadTemplate() {
  const blob = new Blob([SAMPLE_CSV], { type: 'text/csv' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = 'vega-import-template.csv'
  anchor.click()
  URL.revokeObjectURL(url)
}

async function submit() {
  if (!file.value) return

  isImporting.value = true
  importError.value = ''
  try {
    report.value = await props.importLinks(file.value)
  } catch (err) {
    importError.value = err instanceof Error ? err.message : 'Import failed.'
  } finally {
    isImporting.value = false
  }
}
</script>

<template>
  <Dialog v-model:open="open">
    <DialogContent class="bg-neutral-900 border-neutral-800 text-neutral-100 rounded-2xl max-w-lg">
      <DialogHeader>
        <DialogTitle class="text-xl font-bold flex items-center gap-2">
          <Upload class="w-5 h-5 text-emerald-400" /> Import Links from CSV
        </DialogTitle>
        <DialogDescription class="text-neutral-400">
          One row per link. Only a <code class="text-emerald-400">url</code> column is required;
          <code class="text-emerald-400">hash</code>, <code class="text-emerald-400">title</code>,
          <code class="text-emerald-400">tags</code>, <code class="text-emerald-400">folder</code>,
          <code class="text-emerald-400">domain</code> and
          <code class="text-emerald-400">expires_at</code> are optional.
        </DialogDescription>
      </DialogHeader>

      <div class="space-y-4 py-2 max-h-[55vh] overflow-y-auto pr-1">
        <label
          class="flex flex-col items-center justify-center gap-2 p-6 bg-neutral-950/40 border border-dashed border-neutral-800 rounded-xl cursor-pointer hover:border-emerald-500/30 transition-colors"
        >
          <Upload class="w-6 h-6 text-neutral-600" />
          <span class="text-sm font-medium text-neutral-300">
            {{ file ? file.name : 'Choose a CSV file' }}
          </span>
          <span class="text-[11px] text-neutral-600">Up to 500 rows, 2 MB</span>
          <input type="file" accept=".csv,text/csv" class="hidden" @change="pickFile" />
        </label>

        <Button
          variant="ghost"
          size="sm"
          class="text-xs text-neutral-400 hover:text-emerald-400 hover:bg-neutral-800 rounded-lg gap-1.5"
          @click="downloadTemplate"
        >
          <Download class="w-3.5 h-3.5" /> Download a template
        </Button>

        <p
          v-if="importError"
          class="text-rose-400 text-sm bg-rose-950/20 border border-rose-500/20 p-3 rounded-xl"
        >
          {{ importError }}
        </p>

        <div v-if="report" class="space-y-3">
          <p
            class="text-sm flex items-center gap-2 bg-emerald-950/20 border border-emerald-500/20 text-emerald-400 p-3 rounded-xl"
          >
            <CheckCircle2 class="w-4 h-4 shrink-0" />
            Created {{ report.created }} link{{ report.created === 1 ? '' : 's'
            }}<template v-if="report.skipped"> , skipped {{ report.skipped }}</template
            >.
          </p>

          <!-- Rows are independent, so a partial import is the normal outcome
               and the failures need to be actionable rather than a count. -->
          <div v-if="report.errors.length" class="space-y-1.5">
            <div
              class="text-xs font-bold text-amber-400 uppercase tracking-wider flex items-center gap-1.5"
            >
              <AlertTriangle class="w-3.5 h-3.5" /> Rows that were skipped
            </div>
            <ul class="space-y-1">
              <li
                v-for="rowError in report.errors"
                :key="rowError.row"
                class="text-[11px] text-neutral-400 bg-neutral-950/40 border border-neutral-850 rounded-lg px-3 py-2"
              >
                <span class="text-neutral-500 font-semibold">Line {{ rowError.row }}</span>
                <span v-if="rowError.url" class="text-neutral-600"> · {{ rowError.url }}</span>
                <span class="block text-rose-400/90">{{ rowError.message }}</span>
              </li>
            </ul>
          </div>
        </div>
      </div>

      <DialogFooter>
        <Button
          variant="ghost"
          class="hover:bg-neutral-800 rounded-xl text-neutral-400"
          @click="open = false"
        >
          {{ report ? 'Done' : 'Cancel' }}
        </Button>
        <Button
          :disabled="!file || isImporting"
          class="bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-neutral-950 font-bold rounded-xl px-6"
          @click="submit"
        >
          {{ isImporting ? 'Importing...' : 'Import' }}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
