import { computed, ref, watch } from 'vue'
import { api } from '@/lib/api'
import { buildCreatePayload, buildUpdatePayload, type LinkForm, type ShortLink } from '@/lib/links'

export type LinkSort = 'created_at' | 'hash' | 'expires_at'
export type LinkOrder = 'asc' | 'desc'
export type LinkStatusFilter = 'all' | 'active' | 'paused' | 'expired'

/** A folder or domain filter is an ID, "none" for the unassigned links, or off. */
export type OwnedFilter = number | 'none' | null

const PAGE_SIZE = 6
const SEARCH_DEBOUNCE_MS = 300

export interface ImportRowError {
  row: number
  url?: string
  message: string
}

export interface ImportReport {
  created: number
  skipped: number
  errors: ImportRowError[]
}

/**
 * Owns the link list: pagination, the server-side filters, and the write
 * operations that need to refresh it. Kept out of the view so the dashboard
 * components can stay presentational.
 */
export function useLinks() {
  const links = ref<ShortLink[]>([])
  const totalLinks = ref(0)
  const isLoading = ref(false)
  const loadError = ref('')

  const currentPage = ref(1)
  const pageSize = ref(PAGE_SIZE)

  const search = ref('')
  const sort = ref<LinkSort>('created_at')
  const order = ref<LinkOrder>('desc')
  const status = ref<LinkStatusFilter>('all')
  const tagFilter = ref<number | null>(null)
  const folderFilter = ref<OwnedFilter>(null)
  const domainFilter = ref<OwnedFilter>(null)

  // Selection is deliberately per-page. Carrying it across a page change would
  // let a bulk delete remove rows the user is no longer looking at.
  const selectedIds = ref<number[]>([])

  const totalPages = computed(() => Math.ceil(totalLinks.value / pageSize.value))
  const firstShown = computed(() =>
    totalLinks.value === 0 ? 0 : (currentPage.value - 1) * pageSize.value + 1,
  )
  const lastShown = computed(() => (currentPage.value - 1) * pageSize.value + links.value.length)
  const hasFilters = computed(
    () =>
      search.value.trim() !== '' ||
      status.value !== 'all' ||
      tagFilter.value !== null ||
      folderFilter.value !== null ||
      domainFilter.value !== null,
  )

  const selectedCount = computed(() => selectedIds.value.length)
  const allOnPageSelected = computed(
    () =>
      links.value.length > 0 && links.value.every((link) => selectedIds.value.includes(link.id)),
  )

  function clearSelection() {
    selectedIds.value = []
  }

  function toggleSelected(id: number) {
    selectedIds.value = selectedIds.value.includes(id)
      ? selectedIds.value.filter((selected) => selected !== id)
      : [...selectedIds.value, id]
  }

  function toggleSelectAll() {
    selectedIds.value = allOnPageSelected.value ? [] : links.value.map((link) => link.id)
  }

  function clearAllFilters() {
    search.value = ''
    status.value = 'all'
    tagFilter.value = null
    folderFilter.value = null
    domainFilter.value = null
  }

  async function fetchLinks() {
    isLoading.value = true
    loadError.value = ''

    const params = new URLSearchParams({
      page: String(currentPage.value),
      limit: String(pageSize.value),
      sort: sort.value,
      order: order.value,
      status: status.value,
    })
    if (search.value.trim()) params.set('q', search.value.trim())
    if (tagFilter.value !== null) params.set('tag', String(tagFilter.value))
    if (folderFilter.value !== null) params.set('folder', String(folderFilter.value))
    if (domainFilter.value !== null) params.set('domain', String(domainFilter.value))

    try {
      const res = await api.get(`/links?${params}`)
      links.value = res.links
      totalLinks.value = res.total
      clearSelection()

      // Deleting the last row of the last page leaves the user stranded on an
      // empty page; step back instead of showing "no links".
      if (currentPage.value > 1 && links.value.length === 0 && totalLinks.value > 0) {
        currentPage.value = Math.min(currentPage.value - 1, Math.max(1, totalPages.value))
      }
    } catch (err) {
      loadError.value = err instanceof Error ? err.message : 'Failed to load links'
      console.error('Failed to fetch links', err)
    } finally {
      isLoading.value = false
    }
  }

  watch(currentPage, fetchLinks)

  // Changing a filter invalidates the current page number, so reset to the first
  // page and let that watcher do the fetch when the page actually changes.
  function resetToFirstPage() {
    if (currentPage.value === 1) {
      // Already on page one, so the currentPage watcher will not fire. Errors
      // are captured into loadError by fetchLinks itself.
      void fetchLinks()
    } else {
      currentPage.value = 1
    }
  }

  watch([sort, order, status, tagFilter, folderFilter, domainFilter], resetToFirstPage)

  let searchTimer: ReturnType<typeof setTimeout> | undefined
  watch(search, () => {
    clearTimeout(searchTimer)
    searchTimer = setTimeout(resetToFirstPage, SEARCH_DEBOUNCE_MS)
  })

  async function createLink(form: LinkForm) {
    await api.post('/links', buildCreatePayload(form))
    resetToFirstPage()
  }

  async function updateLink(id: number, form: LinkForm) {
    await api.put(`/links/${id}`, buildUpdatePayload(form))
    await fetchLinks()
  }

  async function deleteLink(id: number) {
    await api.delete(`/links/${id}`)
    await fetchLinks()
  }

  /**
   * Deletes every selected link in one request. The server filters the list
   * down to links the caller owns, so a stale selection cannot reach anything
   * that is not theirs.
   */
  async function deleteSelected() {
    if (selectedIds.value.length === 0) return 0

    const res = await api.post('/links/bulk-delete', { ids: selectedIds.value })
    clearSelection()
    await fetchLinks()

    return Number(res.deleted ?? 0)
  }

  /** Uploads a CSV and returns the per-row report the importer produced. */
  async function importLinks(file: File): Promise<ImportReport> {
    const formData = new FormData()
    formData.append('file', file)

    const res = await api.upload('/links/import', formData)
    resetToFirstPage()

    return {
      created: Number(res.created ?? 0),
      skipped: Number(res.skipped ?? 0),
      errors: res.errors ?? [],
    }
  }

  /** Pause, resume, or revive a burned one-time link. */
  async function setLinkActive(id: number, isActive: boolean) {
    await api.put(`/links/${id}`, { is_active: isActive })
    await fetchLinks()
  }

  return {
    links,
    totalLinks,
    isLoading,
    loadError,
    currentPage,
    pageSize,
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
  }
}
