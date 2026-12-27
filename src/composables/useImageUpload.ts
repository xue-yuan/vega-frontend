import { ref } from 'vue'
import { api } from '@/lib/api'

/**
 * Uploads an OG image and returns its public URL, or null if the upload failed.
 * The caller decides which field to write the URL into.
 */
export function useImageUpload() {
  const isUploading = ref(false)
  const uploadError = ref('')

  async function uploadImage(event: Event): Promise<string | null> {
    const input = event.target as HTMLInputElement
    const file = input.files?.[0]
    if (!file) return null

    const formData = new FormData()
    formData.append('image', file)

    isUploading.value = true
    uploadError.value = ''
    try {
      const res = await api.upload('/upload', formData)
      return res.url ?? null
    } catch (err) {
      uploadError.value = err instanceof Error ? err.message : 'Failed to upload image'
      return null
    } finally {
      isUploading.value = false
      // Let the same file be picked again after a failure.
      input.value = ''
    }
  }

  return { uploadImage, isUploading, uploadError }
}
