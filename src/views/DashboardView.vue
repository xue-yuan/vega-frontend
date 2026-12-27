<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useLinks } from '@/composables/useLinks'
import { linkPath, linkUrl, type ShortLink } from '@/lib/links'
import { useTaxonomy } from '@/composables/useTaxonomy'
import DashboardHeader from '@/components/dashboard/DashboardHeader.vue'
import CreateLinkCard from '@/components/dashboard/CreateLinkCard.vue'
import LinkList from '@/components/dashboard/LinkList.vue'
import EditLinkDialog from '@/components/dashboard/EditLinkDialog.vue'
import AnalyticsDialog from '@/components/dashboard/AnalyticsDialog.vue'
import QrCodeDialog from '@/components/dashboard/QrCodeDialog.vue'
import RouteIdDialog from '@/components/dashboard/RouteIdDialog.vue'
import DomainsDialog from '@/components/dashboard/DomainsDialog.vue'
import OrganizeDialog from '@/components/dashboard/OrganizeDialog.vue'
import AccountDialog from '@/components/dashboard/AccountDialog.vue'
import ImportLinksDialog from '@/components/dashboard/ImportLinksDialog.vue'

const router = useRouter()
const authStore = useAuthStore()

const {
  links,
  totalLinks,
  isLoading,
  loadError,
  currentPage,
  totalPages,
  firstShown,
  lastShown,
  search,
  sort,
  order,
  status,
  tagFilter,
  folderFilter,
  domainFilter,
  hasFilters,
  clearAllFilters,
  selectedIds,
  selectedCount,
  allOnPageSelected,
  toggleSelected,
  toggleSelectAll,
  clearSelection,
  fetchLinks,
  createLink,
  updateLink,
  deleteLink,
  deleteSelected,
  importLinks,
  setLinkActive,
} = useLinks()

const { refresh: refreshTaxonomy } = useTaxonomy()

const routeId = computed(() => authStore.user?.route_id ?? null)

const editingLink = ref<ShortLink | null>(null)
const showEditDialog = ref(false)
const qrLink = ref<ShortLink | null>(null)
const showQrDialog = ref(false)
const analyticsLink = ref<ShortLink | null>(null)
const showAnalyticsDialog = ref(false)
const showProfileDialog = ref(false)
const showDomainsDialog = ref(false)
const showOrganizeDialog = ref(false)
const showAccountDialog = ref(false)
const showImportDialog = ref(false)

const copiedLinkId = ref<number | null>(null)
const actionError = ref('')

onMounted(fetchLinks)

function openEdit(link: ShortLink) {
  editingLink.value = link
  showEditDialog.value = true
}

function openQr(link: ShortLink) {
  qrLink.value = link
  showQrDialog.value = true
}

function openAnalytics(link: ShortLink) {
  analyticsLink.value = link
  showAnalyticsDialog.value = true
}

async function copyLink(link: ShortLink) {
  try {
    await navigator.clipboard.writeText(linkUrl(link, routeId.value))
    copiedLinkId.value = link.id
    setTimeout(() => (copiedLinkId.value = null), 2000)
  } catch {
    actionError.value = 'Could not copy to the clipboard.'
  }
}

async function removeLink(link: ShortLink) {
  if (!confirm(`Delete ${linkPath(link, routeId.value)}?`)) return
  actionError.value = ''
  try {
    await deleteLink(link.id)
  } catch (err) {
    actionError.value = err instanceof Error ? err.message : 'Failed to delete link.'
  }
}

async function removeSelected() {
  if (
    !confirm(
      `Delete ${selectedCount.value} link${selectedCount.value === 1 ? '' : 's'}? This cannot be undone.`,
    )
  ) {
    return
  }

  actionError.value = ''
  try {
    await deleteSelected()
    // Tag and folder counts are stale once links disappear from under them.
    await refreshTaxonomy()
  } catch (err) {
    actionError.value = err instanceof Error ? err.message : 'Failed to delete the selected links.'
  }
}

async function handleAccountDeleted() {
  router.push('/login')
}

async function toggleActive(link: ShortLink) {
  actionError.value = ''
  try {
    await setLinkActive(link.id, !link.is_active)
  } catch (err) {
    actionError.value = err instanceof Error ? err.message : 'Failed to update link.'
  }
}

async function handleLogout() {
  await authStore.logout()
  router.push('/login')
}
</script>

<template>
  <div
    class="min-h-screen bg-neutral-950 text-neutral-100 flex flex-col font-sans selection:bg-emerald-500/30 selection:text-emerald-300"
  >
    <DashboardHeader
      :route-id="routeId"
      @open-profile="showProfileDialog = true"
      @open-domains="showDomainsDialog = true"
      @open-organize="showOrganizeDialog = true"
      @open-account="showAccountDialog = true"
      @logout="handleLogout"
    />

    <main class="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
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

      <p
        v-if="actionError"
        class="text-rose-400 text-sm bg-rose-950/20 border border-rose-500/20 p-3 rounded-xl"
      >
        {{ actionError }}
      </p>

      <div class="space-y-8">
        <CreateLinkCard :route-id="routeId" :create="createLink" />

        <LinkList
          v-model:page="currentPage"
          v-model:search="search"
          v-model:status="status"
          v-model:sort="sort"
          v-model:order="order"
          v-model:tag="tagFilter"
          v-model:folder="folderFilter"
          v-model:domain="domainFilter"
          :links="links"
          :route-id="routeId"
          :is-loading="isLoading"
          :load-error="loadError"
          :has-filters="hasFilters"
          :total-links="totalLinks"
          :first-shown="firstShown"
          :last-shown="lastShown"
          :total-pages="totalPages"
          :copied-link-id="copiedLinkId"
          :selected-ids="selectedIds"
          :selected-count="selectedCount"
          :all-on-page-selected="allOnPageSelected"
          @copy="copyLink"
          @edit="openEdit"
          @qr="openQr"
          @analytics="openAnalytics"
          @remove="removeLink"
          @toggle-active="toggleActive"
          @toggle-selected="toggleSelected($event.id)"
          @toggle-select-all="toggleSelectAll"
          @clear-selection="clearSelection"
          @delete-selected="removeSelected"
          @clear-filters="clearAllFilters"
          @import="showImportDialog = true"
        />
      </div>
    </main>

    <RouteIdDialog v-model:open="showProfileDialog" />

    <EditLinkDialog
      v-model:open="showEditDialog"
      :link="editingLink"
      :route-id="routeId"
      :save="updateLink"
    />

    <AnalyticsDialog v-model:open="showAnalyticsDialog" :link="analyticsLink" :route-id="routeId" />

    <QrCodeDialog v-model:open="showQrDialog" :link="qrLink" :route-id="routeId" />

    <DomainsDialog v-model:open="showDomainsDialog" />

    <OrganizeDialog v-model:open="showOrganizeDialog" />

    <AccountDialog v-model:open="showAccountDialog" @deleted="handleAccountDeleted" />

    <ImportLinksDialog v-model:open="showImportDialog" :import-links="importLinks" />
  </div>
</template>
