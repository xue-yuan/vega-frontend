<script setup lang="ts">
import { ref, onMounted, computed, watch, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { api } from '@/lib/api'
import QRCode from 'qrcode'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Link2,
  Copy,
  Check,
  Trash2,
  BarChart3,
  Edit2,
  Lock,
  Unlock,
  LogOut,
  User,
  Settings,
  Plus,
  Globe,
  ExternalLink,
  ChevronRight,
  TrendingUp,
  Calendar,
  Upload,
  QrCode,
  Zap,
  MoreVertical,
  MousePointerClick,
  Smartphone,
  Monitor,
  ChevronLeft,
} from '@lucide/vue'

import { Line, Pie } from 'vue-chartjs'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
} from 'chart.js'

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
)

const router = useRouter()
const authStore = useAuthStore()

const links = ref<any[]>([])
const routeIDInput = ref('')
const isUpdatingRouteID = ref(false)
const routeIDError = ref('')
const routeIDSuccess = ref(false)

const currentPage = ref(1)
const pageSize = ref(6)
const totalLinks = ref(0)
const totalPages = computed(() => Math.ceil(totalLinks.value / pageSize.value))
const firstShown = computed(() =>
  totalLinks.value === 0 ? 0 : (currentPage.value - 1) * pageSize.value + 1,
)
const lastShown = computed(() => (currentPage.value - 1) * pageSize.value + links.value.length)

const originalUrl = ref('')
const customHash = ref('')
const enablePassword = ref(false)
const password = ref('')
const enableOg = ref(false)
const ogTitle = ref('')
const ogDescription = ref('')
const ogImage = ref('')
const enableExpiration = ref(false)
const expiresAt = ref('')
const enableOneTime = ref(false)
const fallbackUrl = ref('')
const isABTest = ref(false)
const abDestinations = ref<Array<{ url: string; weight: number }>>([
  { url: '', weight: 50 },
  { url: '', weight: 50 },
])
const enableDevice = ref(false)
const iosUrl = ref('')
const androidUrl = ref('')
const desktopUrl = ref('')
const isGeoTargeted = ref(false)
const geoRules = ref<Array<{ country_code: string; url: string }>>([])
const isCreating = ref(false)
const createError = ref('')

const showEditDialog = ref(false)
const editingLink = ref<any>(null)
const editPassword = ref('')
const editClearPassword = ref(false)
const editOgTitle = ref('')
const editOgDescription = ref('')
const editOgImage = ref('')
const editExpiresAt = ref('')
const editClearExpiration = ref(false)
const editIsOneTime = ref(false)
const editFallbackUrl = ref('')
const editIsABTest = ref(false)
const editABDestinations = ref<Array<{ url: string; weight: number }>>([])
const editEnableDevice = ref(false)
const editIosUrl = ref('')
const editAndroidUrl = ref('')
const editDesktopUrl = ref('')
const editIsGeoTargeted = ref(false)
const editGeoRules = ref<Array<{ country_code: string; url: string }>>([])
const isEditing = ref(false)
const editError = ref('')

const showQrDialog = ref(false)
const qrLink = ref<any>(null)
const qrFgColor = ref('#10b981')
const qrBgColor = ref('#09090b')
const qrCanvas = ref<HTMLCanvasElement | null>(null)

const showAnalyticsDialog = ref(false)
const analyticsLink = ref<any>(null)
const analyticsData = ref<any>(null)
const isLoadingAnalytics = ref(false)
const copiedLinkId = ref<number | null>(null)
const showProfileDialog = ref(false)
const showRouteIDConfirm = ref(false)

const fetchLinks = async () => {
  try {
    const res = await api.get(`/links?page=${currentPage.value}&limit=${pageSize.value}`)
    links.value = res.links
    totalLinks.value = res.total

    if (currentPage.value > 1 && links.value.length === 0 && totalLinks.value > 0) {
      currentPage.value = Math.min(currentPage.value - 1, Math.max(1, totalPages.value))
    }
  } catch (err) {
    console.error('Failed to fetch links', err)
  }
}

watch(currentPage, () => {
  fetchLinks()
})

onMounted(() => {
  if (authStore.user?.route_id) {
    routeIDInput.value = authStore.user.route_id
  }
  fetchLinks()
})

const handleLogout = async () => {
  await authStore.logout()
  router.push('/login')
}

watch(routeIDInput, (value) => {
  const normalized = value.replace(/^@+/, '').toLowerCase()
  if (normalized !== value) {
    routeIDInput.value = normalized
  }
})

const handleUpdateRouteID = async () => {
  if (!routeIDInput.value) return

  if (authStore.user?.route_id) {
    showRouteIDConfirm.value = true
    return
  }

  await doUpdateRouteID()
}

const doUpdateRouteID = async () => {
  try {
    isUpdatingRouteID.value = true
    routeIDError.value = ''
    routeIDSuccess.value = false
    const res = await api.put('/auth/profile', { route_id: routeIDInput.value })
    authStore.updateRouteID(res.route_id)
    routeIDInput.value = res.route_id
    routeIDSuccess.value = true
    showRouteIDConfirm.value = false
    setTimeout(() => {
      routeIDSuccess.value = false
    }, 3000)
  } catch (err: any) {
    routeIDError.value = err.message || 'Failed to update custom route ID'
  } finally {
    isUpdatingRouteID.value = false
  }
}

const handleCreateLink = async () => {
  if (!originalUrl.value) return
  try {
    isCreating.value = true
    createError.value = ''

    const payload: any = {
      original_url: originalUrl.value,
    }

    if (customHash.value.trim()) {
      payload.custom_hash = customHash.value.trim()
    }

    if (enablePassword.value && password.value) {
      payload.password = password.value
    }

    if (enableOg.value) {
      if (ogTitle.value.trim()) payload.og_title = ogTitle.value.trim()
      if (ogDescription.value.trim()) payload.og_description = ogDescription.value.trim()
      if (ogImage.value.trim()) payload.og_image = ogImage.value.trim()
    }

    if (enableExpiration.value && expiresAt.value) {
      payload.expires_at = new Date(expiresAt.value).toISOString()
    }

    payload.is_one_time = enableOneTime.value
    if (fallbackUrl.value.trim()) {
      payload.fallback_url = fallbackUrl.value.trim()
    }

    payload.is_ab_test = isABTest.value
    if (isABTest.value) {
      payload.ab_destinations = abDestinations.value
        .filter((d) => d.url.trim() !== '')
        .map((d) => ({ url: d.url.trim(), weight: Number(d.weight) }))
    }

    if (enableDevice.value) {
      if (iosUrl.value.trim()) payload.ios_url = iosUrl.value.trim()
      if (androidUrl.value.trim()) payload.android_url = androidUrl.value.trim()
      if (desktopUrl.value.trim()) payload.desktop_url = desktopUrl.value.trim()
    }

    payload.is_geo_targeted = isGeoTargeted.value
    if (isGeoTargeted.value) {
      payload.geo_rules = geoRules.value
        .filter((r) => r.country_code.trim() !== '' && r.url.trim() !== '')
        .map((r) => ({ country_code: r.country_code.trim().toUpperCase(), url: r.url.trim() }))
    }

    await api.post('/links', payload)

    originalUrl.value = ''
    customHash.value = ''
    enablePassword.value = false
    password.value = ''
    enableOg.value = false
    ogTitle.value = ''
    ogDescription.value = ''
    ogImage.value = ''
    enableExpiration.value = false
    expiresAt.value = ''
    enableOneTime.value = false
    fallbackUrl.value = ''
    isABTest.value = false
    abDestinations.value = [
      { url: '', weight: 50 },
      { url: '', weight: 50 },
    ]
    enableDevice.value = false
    iosUrl.value = ''
    androidUrl.value = ''
    desktopUrl.value = ''
    isGeoTargeted.value = false
    geoRules.value = []

    if (currentPage.value !== 1) {
      currentPage.value = 1
    } else {
      await fetchLinks()
    }
  } catch (err: any) {
    createError.value = err.message || 'Failed to create short URL.'
  } finally {
    isCreating.value = false
  }
}

const openEditModal = (link: any) => {
  editingLink.value = link
  editPassword.value = ''
  editClearPassword.value = false
  editOgTitle.value = link.og_title || ''
  editOgDescription.value = link.og_description || ''
  editOgImage.value = link.og_image || ''
  editExpiresAt.value = link.expires_at
    ? new Date(link.expires_at).toISOString().substring(0, 16)
    : ''
  editClearExpiration.value = false
  editIsOneTime.value = link.is_one_time || false
  editFallbackUrl.value = link.fallback_url || ''

  editIsABTest.value = link.is_ab_test || false
  editABDestinations.value =
    link.ab_destinations && link.ab_destinations.length > 0
      ? link.ab_destinations.map((d: any) => ({ url: d.url, weight: d.weight }))
      : [
          { url: '', weight: 50 },
          { url: '', weight: 50 },
        ]

  editEnableDevice.value = !!(link.ios_url || link.android_url || link.desktop_url)
  editIosUrl.value = link.ios_url || ''
  editAndroidUrl.value = link.android_url || ''
  editDesktopUrl.value = link.desktop_url || ''

  editIsGeoTargeted.value = link.is_geo_targeted || false
  editGeoRules.value =
    link.geo_rules && link.geo_rules.length > 0
      ? link.geo_rules.map((r: any) => ({ country_code: r.country_code, url: r.url }))
      : []

  editError.value = ''
  showEditDialog.value = true
}

const handleUpdateLink = async () => {
  if (!editingLink.value) return
  try {
    isEditing.value = true
    editError.value = ''

    const payload: any = {
      clear_password: editClearPassword.value,
      og_title: editOgTitle.value.trim(),
      og_description: editOgDescription.value.trim(),
      og_image: editOgImage.value.trim(),
      clear_expiration: editClearExpiration.value,
      is_one_time: editIsOneTime.value,
      fallback_url: editFallbackUrl.value.trim(),
      is_ab_test: editIsABTest.value,
      ab_destinations: editABDestinations.value
        .filter((d) => d.url.trim() !== '')
        .map((d) => ({ url: d.url.trim(), weight: Number(d.weight) })),
      ios_url: editEnableDevice.value ? editIosUrl.value.trim() : '',
      android_url: editEnableDevice.value ? editAndroidUrl.value.trim() : '',
      desktop_url: editEnableDevice.value ? editDesktopUrl.value.trim() : '',
      is_geo_targeted: editIsGeoTargeted.value,
      geo_rules: editIsGeoTargeted.value
        ? editGeoRules.value
            .filter((r) => r.country_code.trim() !== '' && r.url.trim() !== '')
            .map((r) => ({ country_code: r.country_code.trim().toUpperCase(), url: r.url.trim() }))
        : [],
    }

    if (!editClearPassword.value && editPassword.value) {
      payload.password = editPassword.value
    }

    if (!editClearExpiration.value && editExpiresAt.value) {
      payload.expires_at = new Date(editExpiresAt.value).toISOString()
    }

    await api.put(`/links/${editingLink.value.id}`, payload)
    showEditDialog.value = false
    await fetchLinks()
  } catch (err: any) {
    editError.value = err.message || 'Failed to update short URL.'
  } finally {
    isEditing.value = false
  }
}

const uploadOgImage = async (event: Event, target: 'create' | 'edit') => {
  const fileInput = event.target as HTMLInputElement
  if (!fileInput.files || fileInput.files.length === 0) return

  const file = fileInput.files[0]
  if (!file) return
  const formData = new FormData()
  formData.append('image', file)

  try {
    if (target === 'create') {
      isCreating.value = true
    } else {
      isEditing.value = true
    }
    const res = await api.upload('/upload', formData)
    if (res.url) {
      if (target === 'create') {
        ogImage.value = res.url
      } else {
        editOgImage.value = res.url
      }
    }
  } catch (err: any) {
    alert(err.message || 'Failed to upload image')
  } finally {
    if (target === 'create') {
      isCreating.value = false
    } else {
      isEditing.value = false
    }
    fileInput.value = ''
  }
}

const handleDeleteLink = async (id: number) => {
  if (!confirm('Are you sure you want to delete this short link?')) return
  try {
    await api.delete(`/links/${id}`)
    await fetchLinks()
  } catch (err: any) {
    alert(err.message || 'Failed to delete link.')
  }
}

const openQrModal = (link: any) => {
  qrLink.value = link
  showQrDialog.value = true
}

const addABDestination = () => {
  abDestinations.value.push({ url: '', weight: 50 })
}
const removeABDestination = (index: number) => {
  abDestinations.value.splice(index, 1)
}
const addGeoRule = () => {
  geoRules.value.push({ country_code: '', url: '' })
}
const removeGeoRule = (index: number) => {
  geoRules.value.splice(index, 1)
}

const addEditABDestination = () => {
  editABDestinations.value.push({ url: '', weight: 50 })
}
const removeEditABDestination = (index: number) => {
  editABDestinations.value.splice(index, 1)
}
const addEditGeoRule = () => {
  editGeoRules.value.push({ country_code: '', url: '' })
}
const removeEditGeoRule = (index: number) => {
  editGeoRules.value.splice(index, 1)
}

const generateQrCode = () => {
  if (!qrCanvas.value || !qrLink.value) return
  const url = `${api.baseUrl}/r/${qrLink.value.hash}`
  QRCode.toCanvas(
    qrCanvas.value,
    url,
    {
      width: 256,
      margin: 2,
      color: {
        dark: qrFgColor.value,
        light: qrBgColor.value,
      },
    },
    (err) => {
      if (err) console.error('Failed to generate QR Code', err)
    },
  )
}

watch([showQrDialog, qrFgColor, qrBgColor], async () => {
  if (showQrDialog.value) {
    await nextTick()
    generateQrCode()
  }
})

const downloadQrCode = () => {
  if (!qrCanvas.value || !qrLink.value) return
  const dataURL = qrCanvas.value.toDataURL('image/png')
  const link = document.createElement('a')
  link.href = dataURL
  link.download = `qrcode_${qrLink.value.hash}.png`
  link.click()
}

const openAnalytics = async (link: any) => {
  analyticsLink.value = link
  analyticsData.value = null
  isLoadingAnalytics.value = true
  showAnalyticsDialog.value = true

  try {
    const res = await api.get(`/analytics/${link.id}`)
    analyticsData.value = res
  } catch (err: any) {
    console.error('Failed to load analytics', err)
  } finally {
    isLoadingAnalytics.value = false
  }
}

const getFullShortLink = (link: any) => {
  const routeID = authStore.user?.route_id
  if (routeID) {
    return `${api.baseUrl}/@${routeID}/${link.hash}`
  }
  return `${api.baseUrl}/r/${link.hash}`
}

const copyToClipboard = (link: any) => {
  const fullLink = getFullShortLink(link)
  navigator.clipboard.writeText(fullLink)
  copiedLinkId.value = link.id
  setTimeout(() => {
    copiedLinkId.value = null
  }, 2000)
}

const chartColors = ['#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#6b7280']

const lineChartData = computed(() => {
  if (!analyticsData.value) return null
  const trend = analyticsData.value.clicks_trend
  return {
    labels: trend.map((t: any) => t.date.substring(5)),
    datasets: [
      {
        label: 'Clicks',
        data: trend.map((t: any) => t.count),
        borderColor: '#10b981',
        backgroundColor: 'rgba(16, 185, 129, 0.1)',
        tension: 0.4,
        fill: true,
        pointBackgroundColor: '#10b981',
        pointHoverRadius: 7,
      },
    ],
  }
})

const getPieChartData = (dataArray: any[]) => {
  if (!dataArray || dataArray.length === 0) return null
  return {
    labels: dataArray.map((d) => d.name || 'Direct/Unknown'),
    datasets: [
      {
        data: dataArray.map((d) => d.value),
        backgroundColor: chartColors.slice(0, dataArray.length),
        borderWidth: 1,
        borderColor: '#1e1b4b',
      },
    ],
  }
}

const chartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: {
      labels: {
        color: '#a3a3a3',
        font: { family: 'Geist, sans-serif', size: 11 },
      },
    },
  },
  scales: {
    y: {
      grid: { color: 'rgba(255, 255, 255, 0.05)' },
      ticks: {
        color: '#a3a3a3',
        font: { family: 'Geist, sans-serif' },
        precision: 0,
      },
    },
    x: {
      grid: { display: false },
      ticks: { color: '#a3a3a3', font: { family: 'Geist, sans-serif' } },
    },
  },
}

const pieOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: {
      position: 'bottom' as const,
      labels: {
        color: '#d4d4d4',
        boxWidth: 10,
        font: { family: 'Geist, sans-serif', size: 10 },
      },
    },
  },
}
</script>

<template>
  <div
    class="min-h-screen bg-neutral-950 text-neutral-100 flex flex-col font-sans selection:bg-emerald-500/30 selection:text-emerald-300"
  >
    <header
      class="border-b border-neutral-800/80 bg-neutral-950/80 backdrop-blur-md sticky top-0 z-40"
    >
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        <div class="flex items-center gap-2">
          <div
            class="bg-gradient-to-tr from-emerald-500 to-teal-400 p-1.5 rounded-lg text-neutral-950 font-bold shadow-[0_0_15px_rgba(16,185,129,0.2)]"
          >
            <Link2 class="w-5 h-5 stroke-[2.5]" />
          </div>
          <span
            class="text-xl font-bold tracking-tight bg-gradient-to-r from-neutral-50 via-neutral-200 to-neutral-400 bg-clip-text text-transparent"
          >
            Vega Dashboard
          </span>
        </div>

        <div class="flex items-center gap-4">
          <Button
            variant="ghost"
            class="text-neutral-400 hover:text-neutral-50 hover:bg-neutral-900 border border-neutral-800/60 rounded-xl"
            @click="showProfileDialog = true"
          >
            <User class="w-4 h-4 mr-2 text-emerald-400" />
            <span class="hidden sm:inline font-medium">
              {{
                authStore.user?.route_id ? `@${authStore.user.route_id}` : 'Claim Custom Route ID'
              }}
            </span>
          </Button>

          <Button
            variant="ghost"
            size="icon"
            class="text-neutral-400 hover:text-rose-400 hover:bg-neutral-900 border border-neutral-800/60 rounded-xl shrink-0"
            @click="handleLogout"
          >
            <LogOut class="w-4 h-4" />
          </Button>
        </div>
      </div>
    </header>

    <main class="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2
            class="text-3xl font-extrabold tracking-tight bg-gradient-to-br from-neutral-50 to-neutral-400 bg-clip-text text-transparent"
          >
            Welcome back, {{ authStore.user?.name }}
          </h2>
          <p class="text-neutral-400 text-sm mt-1">
            Create, secure, and monitor your personalized short URLs.
          </p>
        </div>
      </div>

      <div class="space-y-8">
        <div class="space-y-6">
          <Card
            class="bg-neutral-900/40 border-neutral-800/80 backdrop-blur-xl rounded-2xl shadow-xl"
          >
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
                <label class="text-xs font-semibold text-neutral-400 uppercase tracking-wider"
                  >Destination URL</label
                >
                <Input
                  v-model="originalUrl"
                  placeholder="https://example.com/very-long-path..."
                  class="bg-neutral-950 border-neutral-800 focus-visible:ring-emerald-500/50 rounded-xl"
                />
              </div>

              <div class="space-y-2">
                <div class="flex justify-between items-center">
                  <label class="text-xs font-semibold text-neutral-400 uppercase tracking-wider"
                    >Custom Link Path</label
                  >
                  <span class="text-xs text-neutral-500 font-medium">Supports Emoji, Chinese</span>
                </div>
                <div class="flex items-center">
                  <span
                    class="bg-neutral-850 px-3 py-2 text-xs border border-r-0 border-neutral-800 rounded-l-xl text-neutral-400 font-semibold font-mono truncate max-w-[150px]"
                  >
                    /{{ authStore.user?.route_id ? `@${authStore.user.route_id}` : 'r' }}/
                  </span>
                  <Input
                    v-model="customHash"
                    placeholder="my-link, 😊, 測試"
                    class="bg-neutral-950 border-neutral-800 focus-visible:ring-emerald-500/50 rounded-r-xl rounded-l-none flex-1"
                  />
                </div>
              </div>

              <div class="space-y-4 pt-2">
                <label class="text-xs font-semibold text-neutral-400 uppercase tracking-wider block"
                  >Advanced Features</label
                >
                <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                  <div
                    @click="enablePassword = !enablePassword"
                    :class="[
                      'cursor-pointer select-none transition-all duration-300 border rounded-xl p-3.5 flex flex-col justify-between min-h-[100px]',
                      enablePassword
                        ? 'bg-emerald-950/20 border-emerald-500/30 text-emerald-400 shadow-md shadow-emerald-500/5'
                        : 'bg-neutral-950/40 border-neutral-800/60 text-neutral-400 hover:bg-neutral-900/40 hover:border-neutral-700/60',
                    ]"
                  >
                    <div class="flex items-start justify-between">
                      <Lock
                        class="w-5 h-5"
                        :class="enablePassword ? 'text-emerald-400' : 'text-neutral-400'"
                      />
                      <div
                        :class="[
                          'w-4.5 h-4.5 rounded-full border flex items-center justify-center transition-colors duration-200',
                          enablePassword
                            ? 'bg-emerald-500 border-emerald-400 text-neutral-950'
                            : 'border-neutral-800 bg-neutral-950',
                        ]"
                      >
                        <Check v-if="enablePassword" class="w-3 h-3 stroke-[3]" />
                      </div>
                    </div>
                    <div>
                      <div class="text-xs font-bold text-neutral-200">Password Protect</div>
                      <div class="text-[10px] text-neutral-500 leading-tight mt-0.5">
                        Restrict access with a secure password
                      </div>
                    </div>
                  </div>

                  <div
                    @click="enableOg = !enableOg"
                    :class="[
                      'cursor-pointer select-none transition-all duration-300 border rounded-xl p-3.5 flex flex-col justify-between min-h-[100px]',
                      enableOg
                        ? 'bg-emerald-950/20 border-emerald-500/30 text-emerald-400 shadow-md shadow-emerald-500/5'
                        : 'bg-neutral-950/40 border-neutral-800/60 text-neutral-400 hover:bg-neutral-900/40 hover:border-neutral-700/60',
                    ]"
                  >
                    <div class="flex items-start justify-between">
                      <Globe
                        class="w-5 h-5"
                        :class="enableOg ? 'text-emerald-400' : 'text-neutral-400'"
                      />
                      <div
                        :class="[
                          'w-4.5 h-4.5 rounded-full border flex items-center justify-center transition-colors duration-200',
                          enableOg
                            ? 'bg-emerald-500 border-emerald-400 text-neutral-950'
                            : 'border-neutral-800 bg-neutral-950',
                        ]"
                      >
                        <Check v-if="enableOg" class="w-3 h-3 stroke-[3]" />
                      </div>
                    </div>
                    <div>
                      <div class="text-xs font-bold text-neutral-200">Custom OG Metadata</div>
                      <div class="text-[10px] text-neutral-500 leading-tight mt-0.5">
                        Set custom title, description & image previews
                      </div>
                    </div>
                  </div>

                  <div
                    @click="enableExpiration = !enableExpiration"
                    :class="[
                      'cursor-pointer select-none transition-all duration-300 border rounded-xl p-3.5 flex flex-col justify-between min-h-[100px]',
                      enableExpiration
                        ? 'bg-emerald-950/20 border-emerald-500/30 text-emerald-400 shadow-md shadow-emerald-500/5'
                        : 'bg-neutral-950/40 border-neutral-800/60 text-neutral-400 hover:bg-neutral-900/40 hover:border-neutral-700/60',
                    ]"
                  >
                    <div class="flex items-start justify-between">
                      <Calendar
                        class="w-5 h-5"
                        :class="enableExpiration ? 'text-emerald-400' : 'text-neutral-400'"
                      />
                      <div
                        :class="[
                          'w-4.5 h-4.5 rounded-full border flex items-center justify-center transition-colors duration-200',
                          enableExpiration
                            ? 'bg-emerald-500 border-emerald-400 text-neutral-950'
                            : 'border-neutral-800 bg-neutral-950',
                        ]"
                      >
                        <Check v-if="enableExpiration" class="w-3 h-3 stroke-[3]" />
                      </div>
                    </div>
                    <div>
                      <div class="text-xs font-bold text-neutral-200">Link Expiration</div>
                      <div class="text-[10px] text-neutral-500 leading-tight mt-0.5">
                        Auto-disable link access after a set time
                      </div>
                    </div>
                  </div>

                  <div
                    @click="enableOneTime = !enableOneTime"
                    :class="[
                      'cursor-pointer select-none transition-all duration-300 border rounded-xl p-3.5 flex flex-col justify-between min-h-[100px]',
                      enableOneTime
                        ? 'bg-emerald-950/20 border-emerald-500/30 text-emerald-400 shadow-md shadow-emerald-500/5'
                        : 'bg-neutral-950/40 border-neutral-800/60 text-neutral-400 hover:bg-neutral-900/40 hover:border-neutral-700/60',
                    ]"
                  >
                    <div class="flex items-start justify-between">
                      <Zap
                        class="w-5 h-5"
                        :class="enableOneTime ? 'text-emerald-400' : 'text-neutral-400'"
                      />
                      <div
                        :class="[
                          'w-4.5 h-4.5 rounded-full border flex items-center justify-center transition-colors duration-200',
                          enableOneTime
                            ? 'bg-emerald-500 border-emerald-400 text-neutral-950'
                            : 'border-neutral-800 bg-neutral-950',
                        ]"
                      >
                        <Check v-if="enableOneTime" class="w-3 h-3 stroke-[3]" />
                      </div>
                    </div>
                    <div>
                      <div class="text-xs font-bold text-neutral-200">Burn After Reading</div>
                      <div class="text-[10px] text-neutral-500 leading-tight mt-0.5">
                        Self-destruct link immediately after first click
                      </div>
                    </div>
                  </div>

                  <div
                    @click="isABTest = !isABTest"
                    :class="[
                      'cursor-pointer select-none transition-all duration-300 border rounded-xl p-3.5 flex flex-col justify-between min-h-[100px]',
                      isABTest
                        ? 'bg-emerald-950/20 border-emerald-500/30 text-emerald-400 shadow-md shadow-emerald-500/5'
                        : 'bg-neutral-950/40 border-neutral-800/60 text-neutral-400 hover:bg-neutral-900/40 hover:border-neutral-700/60',
                    ]"
                  >
                    <div class="flex items-start justify-between">
                      <TrendingUp
                        class="w-5 h-5"
                        :class="isABTest ? 'text-emerald-400' : 'text-neutral-400'"
                      />
                      <div
                        :class="[
                          'w-4.5 h-4.5 rounded-full border flex items-center justify-center transition-colors duration-200',
                          isABTest
                            ? 'bg-emerald-500 border-emerald-400 text-neutral-950'
                            : 'border-neutral-800 bg-neutral-950',
                        ]"
                      >
                        <Check v-if="isABTest" class="w-3 h-3 stroke-[3]" />
                      </div>
                    </div>
                    <div>
                      <div class="text-xs font-bold text-neutral-200">A/B Split Testing</div>
                      <div class="text-[10px] text-neutral-500 leading-tight mt-0.5">
                        Randomly distribute traffic to multiple URLs
                      </div>
                    </div>
                  </div>

                  <div
                    @click="enableDevice = !enableDevice"
                    :class="[
                      'cursor-pointer select-none transition-all duration-300 border rounded-xl p-3.5 flex flex-col justify-between min-h-[100px]',
                      enableDevice
                        ? 'bg-emerald-950/20 border-emerald-500/30 text-emerald-400 shadow-md shadow-emerald-500/5'
                        : 'bg-neutral-950/40 border-neutral-800/60 text-neutral-400 hover:bg-neutral-900/40 hover:border-neutral-700/60',
                    ]"
                  >
                    <div class="flex items-start justify-between">
                      <Settings
                        class="w-5 h-5"
                        :class="enableDevice ? 'text-emerald-400' : 'text-neutral-400'"
                      />
                      <div
                        :class="[
                          'w-4.5 h-4.5 rounded-full border flex items-center justify-center transition-colors duration-200',
                          enableDevice
                            ? 'bg-emerald-500 border-emerald-400 text-neutral-950'
                            : 'border-neutral-800 bg-neutral-950',
                        ]"
                      >
                        <Check v-if="enableDevice" class="w-3 h-3 stroke-[3]" />
                      </div>
                    </div>
                    <div>
                      <div class="text-xs font-bold text-neutral-200">Device Routing</div>
                      <div class="text-[10px] text-neutral-500 leading-tight mt-0.5">
                        Redirect based on iOS, Android or Desktop
                      </div>
                    </div>
                  </div>

                  <div
                    @click="isGeoTargeted = !isGeoTargeted"
                    :class="[
                      'cursor-pointer select-none transition-all duration-300 border rounded-xl p-3.5 flex flex-col justify-between min-h-[100px] sm:col-span-2 md:col-span-3',
                      isGeoTargeted
                        ? 'bg-emerald-950/20 border-emerald-500/30 text-emerald-400 shadow-md shadow-emerald-500/5'
                        : 'bg-neutral-950/40 border-neutral-800/60 text-neutral-400 hover:bg-neutral-900/40 hover:border-neutral-700/60',
                    ]"
                  >
                    <div class="flex items-start justify-between">
                      <Globe
                        class="w-5 h-5"
                        :class="isGeoTargeted ? 'text-emerald-400' : 'text-neutral-400'"
                      />
                      <div
                        :class="[
                          'w-4.5 h-4.5 rounded-full border flex items-center justify-center transition-colors duration-200',
                          isGeoTargeted
                            ? 'bg-emerald-500 border-emerald-400 text-neutral-950'
                            : 'border-neutral-800 bg-neutral-950',
                        ]"
                      >
                        <Check v-if="isGeoTargeted" class="w-3 h-3 stroke-[3]" />
                      </div>
                    </div>
                    <div>
                      <div class="text-xs font-bold text-neutral-200">Geo-Targeting (IP-based)</div>
                      <div class="text-[10px] text-neutral-500 leading-tight mt-0.5">
                        Target dynamic URLs based on visitor's origin country code
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div class="space-y-4 pt-2 border-t border-neutral-800/30">
                <div
                  v-if="enablePassword"
                  class="space-y-2 p-4 bg-neutral-950/30 border border-neutral-850 rounded-xl animate-in slide-in-from-top-2 duration-200"
                >
                  <div
                    class="text-xs font-bold text-emerald-400 uppercase tracking-wider mb-2 flex items-center gap-2"
                  >
                    <Lock class="w-3.5 h-3.5" /> Password Protection Setup
                  </div>
                  <Input
                    v-model="password"
                    type="password"
                    placeholder="Enter link password..."
                    class="bg-neutral-950 border-neutral-800 focus-visible:ring-emerald-500/50 rounded-xl"
                  />
                </div>

                <div
                  v-if="enableOg"
                  class="space-y-3 p-4 bg-neutral-950/30 border border-neutral-850 rounded-xl animate-in slide-in-from-top-2 duration-200"
                >
                  <div
                    class="text-xs font-bold text-emerald-400 uppercase tracking-wider mb-2 flex items-center gap-2"
                  >
                    <Globe class="w-3.5 h-3.5" /> Social Preview Metadata Setup
                  </div>
                  <Input
                    v-model="ogTitle"
                    placeholder="OG Title (e.g. My Website)"
                    class="bg-neutral-950 border-neutral-800 focus-visible:ring-emerald-500/50 rounded-xl"
                  />
                  <Input
                    v-model="ogDescription"
                    placeholder="OG Description (e.g. Visit my short URL)"
                    class="bg-neutral-950 border-neutral-800 focus-visible:ring-emerald-500/50 rounded-xl"
                  />
                  <div class="flex items-center gap-2">
                    <Input
                      v-model="ogImage"
                      placeholder="OG Image URL (https://...)"
                      class="bg-neutral-950 border-neutral-800 focus-visible:ring-emerald-500/50 rounded-xl flex-1 text-sm h-10"
                    />
                    <label
                      class="bg-neutral-900 hover:bg-neutral-850 text-neutral-300 hover:text-emerald-400 px-3 py-2 rounded-xl text-xs font-semibold cursor-pointer border border-neutral-800 flex items-center gap-1 shrink-0 h-10 select-none transition-colors"
                    >
                      <Upload class="w-3.5 h-3.5" />
                      <span>Upload</span>
                      <input
                        type="file"
                        accept="image/*"
                        class="hidden"
                        @change="uploadOgImage($event, 'create')"
                      />
                    </label>
                  </div>
                </div>

                <div
                  v-if="enableExpiration"
                  class="space-y-2 p-4 bg-neutral-950/30 border border-neutral-850 rounded-xl animate-in slide-in-from-top-2 duration-200"
                >
                  <div
                    class="text-xs font-bold text-emerald-400 uppercase tracking-wider mb-2 flex items-center gap-2"
                  >
                    <Calendar class="w-3.5 h-3.5" /> Link Expiration Setup
                  </div>
                  <Input
                    v-model="expiresAt"
                    type="datetime-local"
                    class="bg-neutral-950 border-neutral-800 focus-visible:ring-emerald-500/50 rounded-xl text-neutral-300"
                  />
                  <span class="text-xs text-neutral-500 block"
                    >Choose the date and time when this link becomes invalid.</span
                  >
                </div>

                <div
                  v-if="enableExpiration || enableOneTime"
                  class="space-y-2 p-4 bg-neutral-950/30 border border-neutral-850 rounded-xl animate-in slide-in-from-top-2 duration-200"
                >
                  <div class="text-xs font-bold text-emerald-400 uppercase tracking-wider mb-2">
                    Fallback URL (Optional)
                  </div>
                  <Input
                    v-model="fallbackUrl"
                    placeholder="https://example.com/fallback-page"
                    class="bg-neutral-950 border-neutral-800 focus-visible:ring-emerald-500/50 rounded-xl"
                  />
                  <span class="text-xs text-neutral-500 block"
                    >Where to redirect visitors after this link expires or is burned.</span
                  >
                </div>

                <div
                  v-if="isABTest"
                  class="space-y-3 p-4 bg-neutral-950/30 border border-neutral-850 rounded-xl animate-in slide-in-from-top-2 duration-200"
                >
                  <div
                    class="text-xs font-bold text-emerald-400 uppercase tracking-wider mb-2 flex items-center gap-2"
                  >
                    <TrendingUp class="w-3.5 h-3.5" /> Split Destinations Setup
                  </div>
                  <div
                    v-for="(dest, index) in abDestinations"
                    :key="index"
                    class="flex gap-2 items-center"
                  >
                    <Input
                      v-model="dest.url"
                      placeholder="Destination URL (https://...)"
                      class="flex-1 bg-neutral-950 border-neutral-800 focus-visible:ring-emerald-500/50 rounded-xl text-sm"
                    />
                    <Input
                      type="number"
                      v-model="dest.weight"
                      placeholder="Weight"
                      class="w-20 bg-neutral-950 border-neutral-800 focus-visible:ring-emerald-500/50 rounded-xl text-center text-sm"
                    />
                    <Button
                      v-if="abDestinations.length > 2"
                      variant="ghost"
                      size="icon"
                      class="text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 shrink-0"
                      @click="removeABDestination(index)"
                    >
                      <Trash2 class="w-4 h-4" />
                    </Button>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    class="w-full border-neutral-800 text-neutral-300 hover:text-emerald-400 hover:border-emerald-500/20"
                    @click="addABDestination"
                  >
                    + Add Destination
                  </Button>
                </div>

                <div
                  v-if="enableDevice"
                  class="space-y-3 p-4 bg-neutral-950/30 border border-neutral-850 rounded-xl animate-in slide-in-from-top-2 duration-200"
                >
                  <div
                    class="text-xs font-bold text-emerald-400 uppercase tracking-wider mb-2 flex items-center gap-2"
                  >
                    <Settings class="w-3.5 h-3.5" /> Device Redirection Setup
                  </div>
                  <div class="space-y-1">
                    <label class="text-[11px] font-semibold text-neutral-400"
                      >iOS Destination</label
                    >
                    <Input
                      v-model="iosUrl"
                      placeholder="Redirect iOS users to... (https://...)"
                      class="bg-neutral-950 border-neutral-800 focus-visible:ring-emerald-500/50 rounded-xl text-sm"
                    />
                  </div>
                  <div class="space-y-1">
                    <label class="text-[11px] font-semibold text-neutral-400"
                      >Android Destination</label
                    >
                    <Input
                      v-model="androidUrl"
                      placeholder="Redirect Android users to... (https://...)"
                      class="bg-neutral-950 border-neutral-800 focus-visible:ring-emerald-500/50 rounded-xl text-sm"
                    />
                  </div>
                  <div class="space-y-1">
                    <label class="text-[11px] font-semibold text-neutral-400"
                      >Desktop Destination</label
                    >
                    <Input
                      v-model="desktopUrl"
                      placeholder="Redirect Desktop users to... (https://...)"
                      class="bg-neutral-950 border-neutral-800 focus-visible:ring-emerald-500/50 rounded-xl text-sm"
                    />
                  </div>
                </div>

                <div
                  v-if="isGeoTargeted"
                  class="space-y-3 p-4 bg-neutral-950/30 border border-neutral-850 rounded-xl animate-in slide-in-from-top-2 duration-200"
                >
                  <div
                    class="text-xs font-bold text-emerald-400 uppercase tracking-wider mb-2 flex items-center gap-2"
                  >
                    <Globe class="w-3.5 h-3.5" /> Geo-Targeting Rules Setup
                  </div>
                  <div
                    v-for="(rule, index) in geoRules"
                    :key="index"
                    class="flex gap-2 items-center"
                  >
                    <Input
                      v-model="rule.country_code"
                      placeholder="Country Code (e.g. US, TW, JP)"
                      class="w-32 bg-neutral-950 border-neutral-800 focus-visible:ring-emerald-500/50 rounded-xl text-center text-sm font-semibold"
                      maxlength="2"
                    />
                    <Input
                      v-model="rule.url"
                      placeholder="Redirection URL (https://...)"
                      class="flex-1 bg-neutral-950 border-neutral-800 focus-visible:ring-emerald-500/50 rounded-xl text-sm"
                    />
                    <Button
                      variant="ghost"
                      size="icon"
                      class="text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 shrink-0"
                      @click="removeGeoRule(index)"
                    >
                      <Trash2 class="w-4 h-4" />
                    </Button>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    class="w-full border-neutral-800 text-neutral-300 hover:text-emerald-400 hover:border-emerald-500/20"
                    @click="addGeoRule"
                  >
                    + Add Geo Rule
                  </Button>
                </div>
              </div>

              <Button
                @click="handleCreateLink"
                :disabled="isCreating || !originalUrl"
                class="w-full bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-neutral-950 font-bold rounded-xl py-6 transition-all duration-300 shadow-lg shadow-emerald-500/10 hover:shadow-emerald-500/20"
              >
                {{ isCreating ? 'Creating...' : 'Shorten URL' }}
              </Button>

              <p v-if="createError" class="text-rose-400 text-sm text-center">
                {{ createError }}
              </p>
            </CardContent>
          </Card>
        </div>

        <div class="space-y-6">
          <Card
            class="bg-neutral-900/40 border-neutral-800/80 backdrop-blur-xl rounded-2xl shadow-xl overflow-hidden"
          >
            <CardHeader class="border-b border-neutral-800/40">
              <CardTitle class="text-lg font-bold text-neutral-100 flex items-center gap-2">
                <Link2 class="w-5 h-5 text-emerald-400" />
                Your Shortened Links
              </CardTitle>
              <CardDescription class="text-neutral-400">
                Manage, edit metadata, and view link performance.
              </CardDescription>
            </CardHeader>
            <CardContent class="p-5">
              <div
                v-if="links.length === 0"
                class="flex flex-col items-center justify-center py-16 text-neutral-500"
              >
                <Link2 class="w-10 h-10 mb-3 text-neutral-700" />
                <p class="text-sm font-medium">No short links created yet</p>
                <p class="text-xs text-neutral-600 mt-1">Create one above to get started!</p>
              </div>

              <div v-else class="grid gap-4 grid-cols-1 md:grid-cols-2 xl:grid-cols-3">
                <div
                  v-for="link in links"
                  :key="link.id"
                  class="group relative bg-neutral-950/60 border border-neutral-800/60 rounded-xl p-5 transition-all duration-300 hover:border-emerald-500/30 hover:shadow-lg hover:shadow-emerald-500/5 hover:bg-neutral-950/80 flex flex-col justify-between"
                >
                  <div>
                    <div class="flex items-center justify-between mb-2.5">
                      <a
                        :href="getFullShortLink(link)"
                        target="_blank"
                        class="text-emerald-400 hover:text-emerald-300 font-bold text-sm tracking-tight truncate transition-colors max-w-[85%] flex items-center gap-1.5"
                      >
                        <Link2 class="w-3.5 h-3.5 shrink-0 opacity-60" />
                        /{{ authStore.user?.route_id ? `@${authStore.user.route_id}` : 'r' }}/{{
                          link.hash
                        }}
                        <ExternalLink
                          class="w-3 h-3 shrink-0 opacity-0 group-hover:opacity-60 transition-opacity"
                        />
                      </a>
                      <DropdownMenu>
                        <DropdownMenuTrigger as-child>
                          <Button
                            size="icon"
                            variant="ghost"
                            class="h-7 w-7 hover:bg-neutral-800 text-neutral-500 hover:text-neutral-200 rounded-lg shrink-0"
                          >
                            <MoreVertical class="w-4 h-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent
                          align="end"
                          class="bg-neutral-900 border-neutral-800 text-neutral-300 rounded-xl"
                        >
                          <DropdownMenuItem
                            class="hover:bg-neutral-800 cursor-pointer"
                            @click="openEditModal(link)"
                          >
                            <Edit2 class="w-4 h-4 mr-2 text-emerald-400" /> Edit Settings
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            class="hover:bg-neutral-800 text-rose-400 focus:text-rose-400 cursor-pointer"
                            @click="handleDeleteLink(link.id)"
                          >
                            <Trash2 class="w-4 h-4 mr-2" /> Delete Link
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>

                    <div
                      class="text-xs text-neutral-500 truncate mb-3 pl-0.5"
                      :title="link.original_url"
                    >
                      → {{ link.original_url }}
                    </div>

                    <div class="flex flex-wrap items-center gap-1.5 mb-3">
                      <span
                        v-if="link.is_one_time && link.is_active"
                        class="bg-rose-500/10 text-rose-400 border border-rose-500/20 px-2 py-0.5 rounded-full text-[10px] font-semibold flex items-center gap-1"
                      >
                        <Zap class="w-2.5 h-2.5" /> One-Time
                      </span>
                      <span
                        v-if="link.is_one_time && !link.is_active"
                        class="bg-zinc-800 text-zinc-500 border border-zinc-700/40 px-2 py-0.5 rounded-full text-[10px] font-semibold flex items-center gap-1"
                      >
                        <Zap class="w-2.5 h-2.5" /> Burned
                      </span>
                      <span
                        v-if="link.has_password"
                        class="bg-amber-500/10 text-amber-400 border border-amber-500/20 px-2 py-0.5 rounded-full text-[10px] font-semibold flex items-center gap-1"
                      >
                        <Lock class="w-2.5 h-2.5" /> Locked
                      </span>
                      <span
                        v-else
                        class="bg-neutral-850 text-neutral-500 border border-neutral-800/40 px-2 py-0.5 rounded-full text-[10px] font-medium flex items-center gap-1"
                      >
                        <Unlock class="w-2.5 h-2.5" /> Public
                      </span>
                      <span
                        v-if="link.og_title"
                        class="bg-sky-500/10 text-sky-400 border border-sky-500/20 px-2 py-0.5 rounded-full text-[10px] font-semibold"
                      >
                        OG
                      </span>
                      <span
                        v-if="link.is_ab_test"
                        class="bg-teal-500/10 text-teal-400 border border-teal-500/20 px-2 py-0.5 rounded-full text-[10px] font-semibold flex items-center gap-1"
                      >
                        <TrendingUp class="w-2.5 h-2.5" /> A/B
                      </span>
                      <span
                        v-if="link.ios_url || link.android_url || link.desktop_url"
                        class="bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 px-2 py-0.5 rounded-full text-[10px] font-semibold flex items-center gap-1"
                      >
                        <Smartphone class="w-2.5 h-2.5" /> Device
                      </span>
                      <span
                        v-if="link.is_geo_targeted"
                        class="bg-violet-500/10 text-violet-400 border border-violet-500/20 px-2 py-0.5 rounded-full text-[10px] font-semibold flex items-center gap-1"
                      >
                        <Globe class="w-2.5 h-2.5" /> Geo
                      </span>
                    </div>

                    <div class="flex items-center gap-2 text-[10px] text-neutral-600 pl-0.5">
                      <Calendar class="w-3 h-3" />
                      <span>{{ new Date(link.created_at).toLocaleDateString() }}</span>
                      <span
                        v-if="link.expires_at"
                        class="font-medium"
                        :class="
                          new Date(link.expires_at) < new Date()
                            ? 'text-rose-400'
                            : 'text-neutral-500'
                        "
                      >
                        ·
                        {{
                          new Date(link.expires_at) < new Date()
                            ? 'Expired'
                            : `Exp ${new Date(link.expires_at).toLocaleDateString()}`
                        }}
                      </span>
                    </div>
                  </div>

                  <div
                    class="flex items-center justify-between mt-4 pt-3 border-t border-neutral-800/40"
                  >
                    <div class="flex items-center gap-1">
                      <Button
                        size="icon"
                        variant="ghost"
                        class="h-8 w-8 hover:bg-neutral-800 text-neutral-500 hover:text-emerald-400 rounded-lg"
                        @click="copyToClipboard(link)"
                        title="Copy link"
                      >
                        <Check
                          v-if="copiedLinkId === link.id"
                          class="w-3.5 h-3.5 text-emerald-400"
                        />
                        <Copy v-else class="w-3.5 h-3.5" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        class="h-8 w-8 hover:bg-neutral-800 text-neutral-500 hover:text-emerald-400 rounded-lg"
                        @click="openQrModal(link)"
                        title="QR Code"
                      >
                        <QrCode class="w-3.5 h-3.5" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        class="h-8 w-8 hover:bg-neutral-800 text-neutral-500 hover:text-emerald-400 rounded-lg"
                        @click="openAnalytics(link)"
                        title="Analytics"
                      >
                        <BarChart3 class="w-3.5 h-3.5" />
                      </Button>
                    </div>
                    <Button
                      size="sm"
                      variant="ghost"
                      class="h-7 text-xs text-neutral-500 hover:text-emerald-400 hover:bg-neutral-800 rounded-lg px-2.5 gap-1"
                      @click="openEditModal(link)"
                    >
                      <Edit2 class="w-3 h-3" /> Edit
                    </Button>
                  </div>
                </div>
              </div>

              <div
                v-if="links.length > 0"
                class="flex items-center justify-between border-t border-neutral-800/30 pt-5 mt-5"
              >
                <div class="text-xs text-neutral-500">
                  Showing {{ firstShown }}–{{ lastShown }} of {{ totalLinks }} links
                </div>
                <div class="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    class="border-neutral-850 bg-neutral-900 text-neutral-300 hover:bg-neutral-800 hover:text-white rounded-lg text-xs gap-1"
                    :disabled="currentPage === 1"
                    @click="currentPage--"
                  >
                    <ChevronLeft class="w-3.5 h-3.5" /> Prev
                  </Button>
                  <span class="text-xs text-neutral-500 px-2 tabular-nums"
                    >{{ currentPage }} / {{ totalPages || 1 }}</span
                  >
                  <Button
                    variant="outline"
                    size="sm"
                    class="border-neutral-850 bg-neutral-900 text-neutral-300 hover:bg-neutral-800 hover:text-white rounded-lg text-xs gap-1"
                    :disabled="currentPage === totalPages || totalPages === 0"
                    @click="currentPage++"
                  >
                    Next <ChevronRight class="w-3.5 h-3.5" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </main>

    <Dialog v-model:open="showProfileDialog">
      <DialogContent
        class="bg-neutral-900 border-neutral-800 text-neutral-100 rounded-2xl max-w-md"
      >
        <DialogHeader>
          <DialogTitle class="text-xl font-bold">Custom Branded Link Space</DialogTitle>
          <DialogDescription class="text-neutral-400">
            Set your unique route identifier. Your short links will begin with
            <code>/@your_id/</code>.
          </DialogDescription>
        </DialogHeader>
        <div class="space-y-4 py-4">
          <div class="space-y-2">
            <label class="text-xs font-semibold text-neutral-400 uppercase tracking-wider"
              >Your Route ID</label
            >
            <div class="flex items-center">
              <span
                class="bg-neutral-850 px-3 py-2 text-sm border border-r-0 border-neutral-800 rounded-l-xl text-neutral-400 font-semibold font-mono select-none h-10 flex items-center"
                >@</span
              >
              <Input
                v-model="routeIDInput"
                placeholder="john_doe"
                class="bg-neutral-950 border-neutral-800 focus-visible:ring-emerald-500/50 rounded-l-none rounded-r-xl flex-1"
              />
            </div>
            <span class="text-xs text-neutral-500 block"
              >Only lowercase letters, numbers, underscores, and hyphens. Max 30 chars.</span
            >
          </div>

          <div
            v-if="routeIDError"
            class="text-rose-400 text-sm bg-rose-950/20 border border-rose-500/20 p-3 rounded-xl"
          >
            {{ routeIDError }}
          </div>

          <div
            v-if="routeIDSuccess"
            class="text-emerald-400 text-sm bg-emerald-950/20 border border-emerald-500/20 p-3 rounded-xl"
          >
            Branded Route ID updated successfully!
          </div>
        </div>
        <DialogFooter>
          <Button
            variant="ghost"
            class="hover:bg-neutral-800 rounded-xl text-neutral-400"
            @click="showProfileDialog = false"
            >Cancel</Button
          >
          <Button
            @click="handleUpdateRouteID"
            :disabled="isUpdatingRouteID || !routeIDInput"
            class="bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-neutral-950 font-bold rounded-xl px-6 transition-all duration-300"
          >
            {{ isUpdatingRouteID ? 'Saving...' : 'Save Changes' }}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    <Dialog v-model:open="showRouteIDConfirm">
      <DialogContent
        class="bg-neutral-900 border-neutral-800 text-neutral-100 rounded-2xl max-w-md"
      >
        <DialogHeader>
          <div class="flex items-start gap-3">
            <span class="text-amber-400 shrink-0 mt-0.5">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                stroke-width="2"
                stroke="currentColor"
                class="w-5 h-5"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126ZM12 15.75h.007v.008H12v-.008Z"
                />
              </svg>
            </span>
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
                <code class="text-amber-400">@{{ authStore.user?.route_id }}</code> after you leave
                it
              </li>
              <li>
                Your links themselves are <strong>not deleted</strong> — they will be accessible
                under your new Route ID
              </li>
            </ul>
          </div>
          <p class="text-neutral-500 text-xs">
            Changing from <code class="text-neutral-400">@{{ authStore.user?.route_id }}</code> to
            <code class="text-emerald-400">{{ routeIDInput }}</code>
          </p>
        </div>

        <DialogFooter class="gap-2">
          <Button
            variant="ghost"
            class="hover:bg-neutral-800 rounded-xl text-neutral-400"
            @click="showRouteIDConfirm = false"
            :disabled="isUpdatingRouteID"
            >Cancel</Button
          >
          <Button
            @click="doUpdateRouteID"
            :disabled="isUpdatingRouteID"
            class="bg-amber-500 hover:bg-amber-400 text-neutral-950 font-bold rounded-xl px-6 transition-all duration-300"
          >
            {{ isUpdatingRouteID ? 'Updating...' : 'Yes, Change Route ID' }}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    <Dialog v-model:open="showEditDialog">
      <DialogContent
        class="bg-neutral-900 border-neutral-800 text-neutral-100 rounded-2xl max-w-lg"
      >
        <DialogHeader>
          <DialogTitle class="text-xl font-bold">Edit Link Settings</DialogTitle>
          <DialogDescription class="text-neutral-400">
            Modify password protection and social preview Open Graph tags.
          </DialogDescription>
        </DialogHeader>
        <div class="space-y-4 py-4 max-h-[60vh] overflow-y-auto pr-1">
          <div class="space-y-2 border-b border-neutral-800/50 pb-4">
            <span class="text-sm font-semibold text-neutral-200 block mb-2">Password Security</span>
            <div class="flex items-center gap-6 mb-2">
              <label class="flex items-center gap-2 text-sm text-neutral-300 cursor-pointer">
                <input
                  type="checkbox"
                  v-model="editClearPassword"
                  class="accent-emerald-500 h-4 w-4"
                />
                Clear Password / Make Public
              </label>
            </div>
            <Input
              v-if="!editClearPassword"
              v-model="editPassword"
              type="password"
              placeholder="Enter new password to change..."
              class="bg-neutral-950 border-neutral-800 focus-visible:ring-emerald-500/50 rounded-xl"
            />
          </div>

          <div class="space-y-2 border-b border-neutral-800/50 pb-4">
            <span class="text-sm font-semibold text-neutral-200 block mb-2">Link Expiration</span>
            <div class="flex items-center gap-6 mb-2">
              <label class="flex items-center gap-2 text-sm text-neutral-300 cursor-pointer">
                <input
                  type="checkbox"
                  v-model="editClearExpiration"
                  class="accent-emerald-500 h-4 w-4"
                />
                Clear Expiration / Make Permanent
              </label>
            </div>
            <Input
              v-if="!editClearExpiration"
              v-model="editExpiresAt"
              type="datetime-local"
              class="bg-neutral-950 border-neutral-800 focus-visible:ring-emerald-500/50 rounded-xl text-neutral-300"
            />
          </div>

          <div class="space-y-2 border-b border-neutral-800/50 pb-4">
            <span class="text-sm font-semibold text-neutral-200 block mb-2">One-Time Link</span>
            <label class="flex items-center gap-2 text-sm text-neutral-300 cursor-pointer">
              <input type="checkbox" v-model="editIsOneTime" class="accent-emerald-500 h-4 w-4" />
              Burn After Reading (One-Time Link)
            </label>
          </div>

          <div class="space-y-2 border-b border-neutral-800/50 pb-4">
            <span class="text-sm font-semibold text-neutral-200 block mb-2"
              >Fallback URL (Optional)</span
            >
            <Input
              v-model="editFallbackUrl"
              placeholder="https://example.com/fallback-page"
              class="bg-neutral-950 border-neutral-800 focus-visible:ring-emerald-500/50 rounded-xl"
            />
            <span class="text-xs text-neutral-500 block"
              >Where to redirect visitors after this link expires or is burned.</span
            >
          </div>

          <div class="space-y-3 pt-2">
            <span class="text-sm font-semibold text-neutral-200 block mb-1"
              >Open Graph Social Previews</span
            >
            <Input
              v-model="editOgTitle"
              placeholder="OG Title (e.g. My Website)"
              class="bg-neutral-950 border-neutral-800 focus-visible:ring-emerald-500/50 rounded-xl"
            />
            <Input
              v-model="editOgDescription"
              placeholder="OG Description (e.g. Visit my short URL)"
              class="bg-neutral-950 border-neutral-800 focus-visible:ring-emerald-500/50 rounded-xl"
            />
            <div class="flex items-center gap-2">
              <Input
                v-model="editOgImage"
                placeholder="OG Image URL (https://...)"
                class="bg-neutral-950 border-neutral-800 focus-visible:ring-emerald-500/50 rounded-xl flex-1 text-sm h-10"
              />
              <label
                class="bg-neutral-900 hover:bg-neutral-855 text-neutral-300 hover:text-emerald-400 px-3 py-2 rounded-xl text-xs font-semibold cursor-pointer border border-neutral-800 flex items-center gap-1 shrink-0 h-10 select-none transition-colors"
              >
                <Upload class="w-3.5 h-3.5" />
                <span>Upload</span>
                <input
                  type="file"
                  accept="image/*"
                  class="hidden"
                  @change="uploadOgImage($event, 'edit')"
                />
              </label>
            </div>
          </div>

          <div class="space-y-3 border-t border-neutral-800/50 pt-4">
            <div class="flex items-center justify-between">
              <span class="text-sm font-semibold text-neutral-200 flex items-center gap-2">
                <TrendingUp class="w-4 h-4 text-emerald-400" /> A/B Split Testing
              </span>
              <input
                type="checkbox"
                v-model="editIsABTest"
                class="accent-emerald-500 h-4 w-4 rounded border-neutral-800 bg-neutral-950"
              />
            </div>
            <div
              v-if="editIsABTest"
              class="space-y-3 p-3 bg-neutral-950/20 border border-neutral-800/40 rounded-xl animate-in slide-in-from-top-2 duration-200"
            >
              <span class="text-xs text-neutral-500 font-semibold uppercase tracking-wider block"
                >Split Destinations</span
              >
              <div
                v-for="(dest, index) in editABDestinations"
                :key="index"
                class="flex gap-2 items-center"
              >
                <Input
                  v-model="dest.url"
                  placeholder="Destination URL (https://...)"
                  class="flex-1 bg-neutral-950 border-neutral-800 focus-visible:ring-emerald-500/50 rounded-xl text-sm"
                />
                <Input
                  type="number"
                  v-model="dest.weight"
                  placeholder="Weight"
                  class="w-20 bg-neutral-950 border-neutral-800 focus-visible:ring-emerald-500/50 rounded-xl text-center text-sm"
                />
                <Button
                  v-if="editABDestinations.length > 2"
                  variant="ghost"
                  size="icon"
                  class="text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 shrink-0"
                  @click="removeEditABDestination(index)"
                >
                  <Trash2 class="w-4 h-4" />
                </Button>
              </div>
              <Button
                variant="outline"
                size="sm"
                class="w-full border-neutral-800 text-neutral-300 hover:text-emerald-400 hover:border-emerald-500/20"
                @click="addEditABDestination"
              >
                + Add Destination
              </Button>
            </div>
          </div>

          <div class="space-y-3 border-t border-neutral-800/50 pt-4">
            <div class="flex items-center justify-between">
              <span class="text-sm font-semibold text-neutral-200 flex items-center gap-2">
                <Settings class="w-4 h-4 text-emerald-400" /> Device Routing
              </span>
              <input
                type="checkbox"
                v-model="editEnableDevice"
                class="accent-emerald-500 h-4 w-4 rounded border-neutral-800 bg-neutral-950"
              />
            </div>
            <div
              v-if="editEnableDevice"
              class="space-y-3 p-3 bg-neutral-950/20 border border-neutral-800/40 rounded-xl animate-in slide-in-from-top-2 duration-200"
            >
              <div class="space-y-1">
                <label class="text-xs font-semibold text-neutral-400">iOS Destination</label>
                <Input
                  v-model="editIosUrl"
                  placeholder="Redirect iOS users to... (https://...)"
                  class="bg-neutral-950 border-neutral-800 focus-visible:ring-emerald-500/50 rounded-xl text-sm"
                />
              </div>
              <div class="space-y-1">
                <label class="text-xs font-semibold text-neutral-400">Android Destination</label>
                <Input
                  v-model="editAndroidUrl"
                  placeholder="Redirect Android users to... (https://...)"
                  class="bg-neutral-950 border-neutral-800 focus-visible:ring-emerald-500/50 rounded-xl text-sm"
                />
              </div>
              <div class="space-y-1">
                <label class="text-xs font-semibold text-neutral-400">Desktop Destination</label>
                <Input
                  v-model="editDesktopUrl"
                  placeholder="Redirect Desktop users to... (https://...)"
                  class="bg-neutral-950 border-neutral-800 focus-visible:ring-emerald-500/50 rounded-xl text-sm"
                />
              </div>
            </div>
          </div>

          <div class="space-y-3 border-t border-neutral-800/50 pt-4 pb-2">
            <div class="flex items-center justify-between">
              <span class="text-sm font-semibold text-neutral-200 flex items-center gap-2">
                <Globe class="w-4 h-4 text-emerald-400" /> Geo-Targeting (IP-based)
              </span>
              <input
                type="checkbox"
                v-model="editIsGeoTargeted"
                class="accent-emerald-500 h-4 w-4 rounded border-neutral-800 bg-neutral-950"
              />
            </div>
            <div
              v-if="editIsGeoTargeted"
              class="space-y-3 p-3 bg-neutral-950/20 border border-neutral-800/40 rounded-xl animate-in slide-in-from-top-2 duration-200"
            >
              <span class="text-xs text-neutral-500 font-semibold uppercase tracking-wider block"
                >Targeting Rules</span
              >
              <div
                v-for="(rule, index) in editGeoRules"
                :key="index"
                class="flex gap-2 items-center"
              >
                <Input
                  v-model="rule.country_code"
                  placeholder="Country Code (e.g. US, TW, JP)"
                  class="w-32 bg-neutral-950 border-neutral-800 focus-visible:ring-emerald-500/50 rounded-xl text-center text-sm font-semibold"
                  maxlength="2"
                />
                <Input
                  v-model="rule.url"
                  placeholder="Redirection URL (https://...)"
                  class="flex-1 bg-neutral-950 border-neutral-800 focus-visible:ring-emerald-500/50 rounded-xl text-sm"
                />
                <Button
                  variant="ghost"
                  size="icon"
                  class="text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 shrink-0"
                  @click="removeEditGeoRule(index)"
                >
                  <Trash2 class="w-4 h-4" />
                </Button>
              </div>
              <Button
                variant="outline"
                size="sm"
                class="w-full border-neutral-800 text-neutral-300 hover:text-emerald-400 hover:border-emerald-500/20"
                @click="addEditGeoRule"
              >
                + Add Geo Rule
              </Button>
            </div>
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
            @click="showEditDialog = false"
            >Cancel</Button
          >
          <Button
            @click="handleUpdateLink"
            :disabled="isEditing"
            class="bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-neutral-950 font-bold rounded-xl px-6 transition-all duration-300"
          >
            {{ isEditing ? 'Saving...' : 'Update Settings' }}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    <Dialog v-model:open="showAnalyticsDialog">
      <DialogContent
        class="bg-neutral-900 border-neutral-800 text-neutral-100 rounded-2xl w-[92vw] max-w-6xl h-[92vh] flex flex-col p-0 overflow-hidden"
      >
        <div class="shrink-0 px-6 pt-6 pb-4 border-b border-neutral-800/60">
          <div class="flex items-start justify-between gap-4">
            <div>
              <h2 class="text-xl font-bold flex items-center gap-2">
                <BarChart3 class="w-5 h-5 text-emerald-400 shrink-0" />
                Link Performance Analytics
              </h2>
              <p class="text-neutral-400 text-sm mt-1 truncate max-w-lg">
                <span class="text-neutral-500">Tracking:</span>
                <code class="text-emerald-300 font-semibold ml-1">{{
                  analyticsLink ? getFullShortLink(analyticsLink) : ''
                }}</code>
              </p>
            </div>
          </div>
        </div>

        <div class="flex-1 overflow-y-auto min-h-0 px-6 py-6 space-y-6">
          <div
            v-if="isLoadingAnalytics"
            class="h-64 flex flex-col gap-3 items-center justify-center text-neutral-400"
          >
            <div
              class="w-10 h-10 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin"
            ></div>
            <span class="text-sm">Aggregating redirection logs...</span>
          </div>

          <div v-else-if="analyticsData" class="space-y-6">
            <div class="grid grid-cols-4 gap-3">
              <div
                class="bg-gradient-to-br from-emerald-950/60 to-teal-950/40 border border-emerald-500/20 p-4 rounded-2xl flex flex-col justify-between gap-3"
              >
                <div class="flex items-center justify-between">
                  <span
                    class="text-xs font-semibold text-emerald-400/80 uppercase tracking-wide whitespace-nowrap"
                    >Total Clicks
                    <span class="text-emerald-400/40 font-normal normal-case tracking-normal"
                      >— all time</span
                    ></span
                  >
                  <div class="bg-emerald-500/10 p-2 rounded-xl shrink-0">
                    <TrendingUp class="w-4 h-4 text-emerald-400" />
                  </div>
                </div>
                <span class="text-5xl font-black text-emerald-400 tracking-tight leading-none">
                  {{ analyticsData.total_clicks.toLocaleString() }}
                </span>
              </div>

              <div
                class="bg-neutral-950/60 border border-neutral-800/80 p-4 rounded-2xl flex flex-col justify-between gap-2"
              >
                <span
                  class="text-xs font-semibold text-neutral-400 uppercase tracking-wide whitespace-nowrap"
                  >Today</span
                >
                <span class="text-3xl font-black text-neutral-100 tracking-tight leading-none">
                  {{ analyticsData.clicks_trend?.slice(-1)[0]?.count ?? 0 }}
                </span>
                <span class="text-xs text-neutral-500">clicks so far</span>
              </div>

              <div
                class="bg-neutral-950/60 border border-neutral-800/80 p-4 rounded-2xl flex flex-col justify-between gap-2"
              >
                <span
                  class="text-xs font-semibold text-neutral-400 uppercase tracking-wide whitespace-nowrap"
                  >Yesterday</span
                >
                <span class="text-3xl font-black text-neutral-100 tracking-tight leading-none">
                  {{ analyticsData.clicks_trend?.slice(-2, -1)[0]?.count ?? 0 }}
                </span>
                <span class="text-xs text-neutral-500">clicks</span>
              </div>

              <div
                class="bg-neutral-950/60 border border-neutral-800/80 p-4 rounded-2xl flex flex-col justify-between gap-2"
              >
                <span
                  class="text-xs font-semibold text-neutral-400 uppercase tracking-wide whitespace-nowrap"
                  >Last 7 Days</span
                >
                <span class="text-3xl font-black text-neutral-100 tracking-tight leading-none">
                  {{
                    analyticsData.clicks_trend?.reduce((s: number, t: any) => s + t.count, 0) ?? 0
                  }}
                </span>
                <span class="text-xs text-neutral-500">clicks</span>
              </div>
            </div>

            <div class="bg-neutral-950/40 border border-neutral-800/60 p-6 rounded-2xl">
              <h4 class="text-sm font-bold text-neutral-200 mb-5 flex items-center gap-2">
                <span class="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                Clicks Over Time
                <span class="text-neutral-500 font-normal text-xs">— last 7 days</span>
              </h4>
              <div class="h-52">
                <Line v-if="lineChartData" :data="lineChartData" :options="chartOptions" />
              </div>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div class="bg-neutral-950/40 border border-neutral-800/60 p-5 rounded-2xl space-y-4">
                <h4
                  class="text-xs font-bold text-neutral-400 uppercase tracking-wider flex items-center gap-1.5"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 20 20"
                    fill="currentColor"
                    class="w-3.5 h-3.5 text-emerald-400"
                  >
                    <path
                      fill-rule="evenodd"
                      d="M12.207 2.232a.75.75 0 0 0 .025 1.06l4.146 3.958H6.375a5.375 5.375 0 0 0 0 10.75H9.75a.75.75 0 0 0 0-1.5H6.375a3.875 3.875 0 0 1 0-7.75h10.003l-4.146 3.957a.75.75 0 0 0 1.036 1.085l5.5-5.25a.75.75 0 0 0 0-1.085l-5.5-5.25a.75.75 0 0 0-1.035.025Z"
                      clip-rule="evenodd"
                    />
                  </svg>
                  Referral Sources
                  <span class="text-neutral-600 font-normal normal-case tracking-normal">— 7d</span>
                </h4>
                <div v-if="analyticsData.referrers?.length" class="space-y-3">
                  <div
                    v-for="item in analyticsData.referrers.slice(0, 6)"
                    :key="item.name"
                    class="space-y-1"
                  >
                    <div class="flex justify-between text-xs">
                      <span class="text-neutral-300 truncate max-w-[70%]">{{
                        item.name || 'Direct'
                      }}</span>
                      <span class="text-neutral-500 shrink-0 ml-2">{{ item.value }}</span>
                    </div>
                    <div class="h-1.5 bg-neutral-800 rounded-full overflow-hidden">
                      <div
                        class="h-full bg-gradient-to-r from-emerald-500 to-teal-400 rounded-full transition-all duration-500"
                        :style="{
                          width: `${Math.round((item.value / analyticsData.referrers[0].value) * 100)}%`,
                        }"
                      ></div>
                    </div>
                  </div>
                </div>
                <p v-else class="text-xs text-neutral-600 py-4 text-center">No referrer data yet</p>
              </div>

              <div class="bg-neutral-950/40 border border-neutral-800/60 p-5 rounded-2xl space-y-4">
                <h4
                  class="text-xs font-bold text-neutral-400 uppercase tracking-wider flex items-center gap-1.5"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 20 20"
                    fill="currentColor"
                    class="w-3.5 h-3.5 text-blue-400"
                  >
                    <path
                      fill-rule="evenodd"
                      d="M10 2a8 8 0 1 0 0 16A8 8 0 0 0 10 2ZM7.94 5.5a7.02 7.02 0 0 0-1.415 1H8.5a8.5 8.5 0 0 1 .085-1H7.94ZM6.083 8a7.02 7.02 0 0 0-.283 2H3.583A6.52 6.52 0 0 1 4.267 8H6.083ZM5.8 12a7.02 7.02 0 0 0 .283 2H4.267A6.52 6.52 0 0 1 3.583 12H5.8Zm1.657 3.5a7.02 7.02 0 0 0 1.415 1H8.585A8.5 8.5 0 0 1 8.5 15.5H7.457Zm3.128 1a7.02 7.02 0 0 0 1.416-1h-1.029a8.5 8.5 0 0 1-.387 1Zm2.83-1a7.02 7.02 0 0 0 1.415-1H12.543a8.5 8.5 0 0 1-.085 1h1.257ZM13.917 12a7.02 7.02 0 0 0 .283-2h2.217A6.52 6.52 0 0 1 15.733 12H13.917Zm.283-4a7.02 7.02 0 0 0-.283-2h1.816a6.52 6.52 0 0 1 .684 2H14.2Z"
                      clip-rule="evenodd"
                    />
                  </svg>
                  Browsers
                  <span class="text-neutral-600 font-normal normal-case tracking-normal">— 7d</span>
                </h4>
                <div v-if="analyticsData.browsers?.length" class="space-y-3">
                  <div
                    v-for="item in analyticsData.browsers.slice(0, 6)"
                    :key="item.name"
                    class="space-y-1"
                  >
                    <div class="flex justify-between text-xs">
                      <span class="text-neutral-300 truncate max-w-[70%]">{{
                        item.name || 'Unknown'
                      }}</span>
                      <span class="text-neutral-500 shrink-0 ml-2">{{ item.value }}</span>
                    </div>
                    <div class="h-1.5 bg-neutral-800 rounded-full overflow-hidden">
                      <div
                        class="h-full bg-gradient-to-r from-blue-500 to-cyan-400 rounded-full transition-all duration-500"
                        :style="{
                          width: `${Math.round((item.value / analyticsData.browsers[0].value) * 100)}%`,
                        }"
                      ></div>
                    </div>
                  </div>
                </div>
                <p v-else class="text-xs text-neutral-600 py-4 text-center">No browser data yet</p>
              </div>

              <div class="bg-neutral-950/40 border border-neutral-800/60 p-5 rounded-2xl space-y-4">
                <h4
                  class="text-xs font-bold text-neutral-400 uppercase tracking-wider flex items-center gap-1.5"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 20 20"
                    fill="currentColor"
                    class="w-3.5 h-3.5 text-violet-400"
                  >
                    <path
                      fill-rule="evenodd"
                      d="M2 4.25A2.25 2.25 0 0 1 4.25 2h11.5A2.25 2.25 0 0 1 18 4.25v8.5A2.25 2.25 0 0 1 15.75 15h-3.105a3.501 3.501 0 0 0 1.1 1.677A.75.75 0 0 1 13.26 18H6.74a.75.75 0 0 1-.484-1.323A3.501 3.501 0 0 0 7.355 15H4.25A2.25 2.25 0 0 1 2 12.75v-8.5Zm1.5 0a.75.75 0 0 1 .75-.75h11.5a.75.75 0 0 1 .75.75v7.5a.75.75 0 0 1-.75.75H4.25a.75.75 0 0 1-.75-.75v-7.5Z"
                      clip-rule="evenodd"
                    />
                  </svg>
                  Operating Systems
                  <span class="text-neutral-600 font-normal normal-case tracking-normal">— 7d</span>
                </h4>
                <div v-if="analyticsData.oss?.length" class="space-y-3">
                  <div
                    v-for="item in analyticsData.oss.slice(0, 6)"
                    :key="item.name"
                    class="space-y-1"
                  >
                    <div class="flex justify-between text-xs">
                      <span class="text-neutral-300 truncate max-w-[70%]">{{
                        item.name || 'Unknown'
                      }}</span>
                      <span class="text-neutral-500 shrink-0 ml-2">{{ item.value }}</span>
                    </div>
                    <div class="h-1.5 bg-neutral-800 rounded-full overflow-hidden">
                      <div
                        class="h-full bg-gradient-to-r from-violet-500 to-purple-400 rounded-full transition-all duration-500"
                        :style="{
                          width: `${Math.round((item.value / analyticsData.oss[0].value) * 100)}%`,
                        }"
                      ></div>
                    </div>
                  </div>
                </div>
                <p v-else class="text-xs text-neutral-600 py-4 text-center">No OS data yet</p>
              </div>
            </div>
          </div>
        </div>

        <div class="shrink-0 px-6 py-4 border-t border-neutral-800/40 flex justify-end">
          <Button
            class="bg-neutral-800 hover:bg-neutral-750 text-neutral-200 rounded-xl px-6"
            @click="showAnalyticsDialog = false"
          >
            Close
          </Button>
        </div>
      </DialogContent>
    </Dialog>

    <Dialog v-model:open="showQrDialog">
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
            <canvas ref="qrCanvas" class="w-48 h-48"></canvas>
          </div>

          <div v-if="qrLink" class="text-center space-y-1">
            <span class="text-xs text-neutral-500 font-semibold uppercase tracking-wider block"
              >Short Link</span
            >
            <span class="text-emerald-400 font-semibold select-all break-all text-sm">
              {{ api.baseUrl }}/r/{{ qrLink.hash }}
            </span>
          </div>

          <div class="w-full grid grid-cols-2 gap-4 pt-2 border-t border-neutral-800/50">
            <div class="space-y-1">
              <label class="text-xs font-bold text-neutral-400 uppercase tracking-wider block"
                >Foreground</label
              >
              <div class="flex items-center gap-2">
                <input
                  type="color"
                  v-model="qrFgColor"
                  class="bg-transparent border border-neutral-800 rounded-lg cursor-pointer h-8 w-8"
                />
                <span class="text-xs font-mono text-neutral-300">{{ qrFgColor }}</span>
              </div>
            </div>

            <div class="space-y-1">
              <label class="text-xs font-bold text-neutral-400 uppercase tracking-wider block"
                >Background</label
              >
              <div class="flex items-center gap-2">
                <input
                  type="color"
                  v-model="qrBgColor"
                  class="bg-transparent border border-neutral-800 rounded-lg cursor-pointer h-8 w-8"
                />
                <span class="text-xs font-mono text-neutral-300">{{ qrBgColor }}</span>
              </div>
            </div>
          </div>
        </div>

        <DialogFooter class="grid grid-cols-2 gap-3 mt-4 pt-4 border-t border-neutral-800/50">
          <Button
            variant="ghost"
            class="hover:bg-neutral-850 text-neutral-400 hover:text-neutral-200 rounded-xl"
            @click="showQrDialog = false"
          >
            Close
          </Button>
          <Button
            class="bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-neutral-950 font-bold rounded-xl"
            @click="downloadQrCode"
          >
            Download PNG
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </div>
</template>
