<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { BarChart3, Download, Globe, Link2, Monitor, Smartphone, TrendingUp } from '@lucide/vue'
import { Line } from 'vue-chartjs'
import {
  CategoryScale,
  Chart as ChartJS,
  Filler,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Title,
  Tooltip,
} from 'chart.js'
import DistributionBars from './DistributionBars.vue'
import { api } from '@/lib/api'
import {
  ANALYTICS_WINDOWS,
  linkUrl,
  type AnalyticsWindow,
  type LinkAnalytics,
  type ShortLink,
} from '@/lib/links'

// Only the line chart is used; registering the arc/pie pieces pulled in a
// renderer nothing draws with.
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Filler,
  Title,
  Tooltip,
  Legend,
)

const props = defineProps<{
  link: ShortLink | null
  routeId?: string | null
}>()

const open = defineModel<boolean>('open', { required: true })

const data = ref<LinkAnalytics | null>(null)
const isLoading = ref(false)
const loadError = ref('')
const windowDays = ref<AnalyticsWindow>(7)
const isExporting = ref(false)

/**
 * Downloads the click rows behind the charts for the range on screen. The
 * charts are aggregates; this is the data underneath them, for a spreadsheet or
 * a warehouse.
 */
async function exportCsv() {
  if (!props.link) return

  isExporting.value = true
  loadError.value = ''
  try {
    await api.download(
      `/analytics/${props.link.id}/export?days=${windowDays.value}`,
      `vega-clicks-${props.link.hash}-${windowDays.value}d.csv`,
    )
  } catch (err) {
    loadError.value = err instanceof Error ? err.message : 'Failed to export the click data'
  } finally {
    isExporting.value = false
  }
}

async function load() {
  if (!props.link) return

  isLoading.value = true
  loadError.value = ''
  try {
    data.value = await api.get(`/analytics/${props.link.id}?days=${windowDays.value}`)
  } catch (err) {
    loadError.value = err instanceof Error ? err.message : 'Failed to load analytics'
    data.value = null
  } finally {
    isLoading.value = false
  }
}

// A fresh link resets the range so the previous link's 90-day view does not
// carry over. Done before the load watcher can fire, so switching links issues
// one request at the default range rather than one per watcher.
watch(
  () => props.link,
  () => {
    windowDays.value = 7
    data.value = null
  },
)

watch(
  [() => props.link, open, windowDays],
  ([link, isOpen]) => {
    if (!isOpen || !link) return
    void load()
  },
  { immediate: true },
)

const fullUrl = computed(() => (props.link ? linkUrl(props.link, props.routeId) : ''))

const todayCount = computed(() => data.value?.clicks_trend.at(-1)?.count ?? 0)
const yesterdayCount = computed(() => data.value?.clicks_trend.at(-2)?.count ?? 0)

const lineChartData = computed(() => {
  if (!data.value) return null
  const trend = data.value.clicks_trend
  return {
    // A 90-day axis cannot fit every label; thin them out but keep the data.
    labels: trend.map((t) => t.date.substring(5)),
    datasets: [
      {
        label: 'Clicks',
        data: trend.map((t) => t.count),
        borderColor: '#10b981',
        backgroundColor: 'rgba(16, 185, 129, 0.1)',
        tension: 0.4,
        fill: true,
        pointBackgroundColor: '#10b981',
        pointRadius: trend.length > 30 ? 0 : 3,
        pointHoverRadius: 7,
      },
    ],
  }
})

const chartOptions = computed(() => ({
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: {
      labels: { color: '#a3a3a3', font: { family: 'Geist, sans-serif', size: 11 } },
    },
  },
  scales: {
    y: {
      beginAtZero: true,
      grid: { color: 'rgba(255, 255, 255, 0.05)' },
      ticks: { color: '#a3a3a3', font: { family: 'Geist, sans-serif' }, precision: 0 },
    },
    x: {
      grid: { display: false },
      ticks: {
        color: '#a3a3a3',
        font: { family: 'Geist, sans-serif' },
        maxTicksLimit: windowDays.value > 30 ? 12 : 10,
        autoSkip: true,
      },
    },
  },
}))
</script>

<template>
  <Dialog v-model:open="open">
    <DialogContent
      class="bg-neutral-900 border-neutral-800 text-neutral-100 rounded-2xl w-[92vw] max-w-6xl h-[92vh] flex flex-col p-0 overflow-hidden"
    >
      <div class="shrink-0 px-6 pt-6 pb-4 border-b border-neutral-800/60">
        <div class="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 class="text-xl font-bold flex items-center gap-2">
              <BarChart3 class="w-5 h-5 text-emerald-400 shrink-0" />
              Link Performance Analytics
            </h2>
            <p class="text-neutral-400 text-sm mt-1 truncate max-w-lg">
              <span class="text-neutral-500">Tracking:</span>
              <code class="text-emerald-300 font-semibold ml-1">{{ fullUrl }}</code>
            </p>
          </div>

          <div class="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              :disabled="isExporting || !link"
              class="border-neutral-800 bg-neutral-950 text-neutral-300 hover:text-emerald-400 hover:border-emerald-500/20 rounded-lg text-xs gap-1.5"
              :title="`Download the raw clicks for the last ${windowDays} days as CSV`"
              @click="exportCsv"
            >
              <Download class="w-3.5 h-3.5" />
              {{ isExporting ? 'Preparing...' : 'Export CSV' }}
            </Button>

            <div
              class="flex items-center rounded-lg border border-neutral-800 bg-neutral-950 p-0.5"
            >
              <button
                v-for="days in ANALYTICS_WINDOWS"
                :key="days"
                type="button"
                :class="[
                  'px-3 py-1.5 text-xs font-medium rounded-md transition-colors',
                  windowDays === days
                    ? 'bg-emerald-500/15 text-emerald-400'
                    : 'text-neutral-500 hover:text-neutral-300',
                ]"
                @click="windowDays = days"
              >
                {{ days }}d
              </button>
            </div>
          </div>
        </div>
      </div>

      <div class="flex-1 overflow-y-auto min-h-0 px-6 py-6 space-y-6">
        <div
          v-if="isLoading"
          class="h-64 flex flex-col gap-3 items-center justify-center text-neutral-400"
        >
          <div
            class="w-10 h-10 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin"
          ></div>
          <span class="text-sm">Aggregating redirection logs...</span>
        </div>

        <p
          v-else-if="loadError"
          class="text-rose-400 text-sm bg-rose-950/20 border border-rose-500/20 p-4 rounded-xl"
        >
          {{ loadError }}
        </p>

        <div v-else-if="data" class="space-y-6">
          <div class="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div
              class="bg-gradient-to-br from-emerald-950/60 to-teal-950/40 border border-emerald-500/20 p-4 rounded-2xl flex flex-col justify-between gap-3"
            >
              <div class="flex items-center justify-between">
                <span class="text-xs font-semibold text-emerald-400/80 uppercase tracking-wide">
                  Total Clicks
                  <span class="text-emerald-400/40 font-normal normal-case tracking-normal">
                    — all time
                  </span>
                </span>
                <div class="bg-emerald-500/10 p-2 rounded-xl shrink-0">
                  <TrendingUp class="w-4 h-4 text-emerald-400" />
                </div>
              </div>
              <span class="text-5xl font-black text-emerald-400 tracking-tight leading-none">
                {{ data.total_clicks.toLocaleString() }}
              </span>
            </div>

            <div
              class="bg-neutral-950/60 border border-neutral-800/80 p-4 rounded-2xl flex flex-col justify-between gap-2"
            >
              <span class="text-xs font-semibold text-neutral-400 uppercase tracking-wide">
                Last {{ data.window_days }} Days
              </span>
              <span class="text-3xl font-black text-neutral-100 tracking-tight leading-none">
                {{ data.window_clicks.toLocaleString() }}
              </span>
              <span class="text-xs text-neutral-500">clicks</span>
            </div>

            <div
              class="bg-neutral-950/60 border border-neutral-800/80 p-4 rounded-2xl flex flex-col justify-between gap-2"
            >
              <span class="text-xs font-semibold text-neutral-400 uppercase tracking-wide">
                Today
              </span>
              <span class="text-3xl font-black text-neutral-100 tracking-tight leading-none">
                {{ todayCount }}
              </span>
              <span class="text-xs text-neutral-500">clicks so far</span>
            </div>

            <div
              class="bg-neutral-950/60 border border-neutral-800/80 p-4 rounded-2xl flex flex-col justify-between gap-2"
            >
              <span class="text-xs font-semibold text-neutral-400 uppercase tracking-wide">
                Yesterday
              </span>
              <span class="text-3xl font-black text-neutral-100 tracking-tight leading-none">
                {{ yesterdayCount }}
              </span>
              <span class="text-xs text-neutral-500">clicks</span>
            </div>
          </div>

          <div class="bg-neutral-950/40 border border-neutral-800/60 p-6 rounded-2xl">
            <h4 class="text-sm font-bold text-neutral-200 mb-5 flex items-center gap-2">
              <span class="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
              Clicks Over Time
              <span class="text-neutral-500 font-normal text-xs">
                — last {{ data.window_days }} days
              </span>
            </h4>
            <div class="h-52">
              <Line v-if="lineChartData" :data="lineChartData" :options="chartOptions" />
            </div>
          </div>

          <!-- Destination attribution is what makes an A/B test readable: it is
               the only view that says which variant the traffic actually got. -->
          <DistributionBars
            v-if="data.destinations.length > 1"
            title="Destinations Served"
            :items="data.destinations"
            :window-days="data.window_days"
            empty-label="Unknown"
            accent="teal"
            :limit="8"
          >
            <template #icon><Link2 class="w-3.5 h-3.5 text-teal-400" /></template>
          </DistributionBars>

          <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
            <DistributionBars
              title="Referral Sources"
              :items="data.referrers"
              :window-days="data.window_days"
              empty-label="Direct"
              accent="emerald"
            >
              <template #icon><TrendingUp class="w-3.5 h-3.5 text-emerald-400" /></template>
            </DistributionBars>

            <DistributionBars
              title="Browsers"
              :items="data.browsers"
              :window-days="data.window_days"
              empty-label="Unknown"
              accent="blue"
            >
              <template #icon><Monitor class="w-3.5 h-3.5 text-blue-400" /></template>
            </DistributionBars>

            <DistributionBars
              title="Operating Systems"
              :items="data.oss"
              :window-days="data.window_days"
              empty-label="Unknown"
              accent="violet"
            >
              <template #icon><Smartphone class="w-3.5 h-3.5 text-violet-400" /></template>
            </DistributionBars>

            <DistributionBars
              title="Countries"
              :items="data.countries"
              :window-days="data.window_days"
              empty-label="Unknown"
              accent="amber"
            >
              <template #icon><Globe class="w-3.5 h-3.5 text-amber-400" /></template>
            </DistributionBars>

            <DistributionBars
              title="Device Types"
              :items="data.devices"
              :window-days="data.window_days"
              empty-label="Unknown"
              accent="teal"
            >
              <template #icon><Smartphone class="w-3.5 h-3.5 text-teal-400" /></template>
            </DistributionBars>
          </div>
        </div>
      </div>

      <div class="shrink-0 px-6 py-4 border-t border-neutral-800/40 flex justify-end">
        <Button
          class="bg-neutral-800 hover:bg-neutral-750 text-neutral-200 rounded-xl px-6"
          @click="open = false"
        >
          Close
        </Button>
      </div>
    </DialogContent>
  </Dialog>
</template>
