import { ref } from 'vue'
import {
  domainsApi,
  foldersApi,
  isVerified,
  tagsApi,
  type CustomDomain,
  type Folder,
  type Tag,
} from '@/lib/organize'

/**
 * The account's tags, folders and domains, loaded once and shared by everything
 * that needs them: the list filters, the link form pickers, and the management
 * dialogs. A module-level store rather than per-component state, so creating a
 * tag in the manager immediately shows up in the picker.
 */
const tags = ref<Tag[]>([])
const folders = ref<Folder[]>([])
const domains = ref<CustomDomain[]>([])
const isLoaded = ref(false)
const loadError = ref('')

export function useTaxonomy() {
  async function refresh() {
    loadError.value = ''
    try {
      const [loadedTags, loadedFolders, loadedDomains] = await Promise.all([
        tagsApi.list(),
        foldersApi.list(),
        domainsApi.list(),
      ])
      tags.value = loadedTags
      folders.value = loadedFolders
      domains.value = loadedDomains
      isLoaded.value = true
    } catch (err) {
      loadError.value = err instanceof Error ? err.message : 'Failed to load tags and folders'
    }
  }

  async function ensureLoaded() {
    if (!isLoaded.value) await refresh()
  }

  /** Only a verified domain resolves, so only those are offered as a target. */
  function verifiedDomains(): CustomDomain[] {
    return domains.value.filter(isVerified)
  }

  function tagById(id: number): Tag | undefined {
    return tags.value.find((tag) => tag.id === id)
  }

  return {
    tags,
    folders,
    domains,
    isLoaded,
    loadError,
    refresh,
    ensureLoaded,
    verifiedDomains,
    tagById,
  }
}
