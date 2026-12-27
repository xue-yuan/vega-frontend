/**
 * UTM parameters live in the destination URL itself rather than in a column of
 * their own: the analytics tool on the other end reads them off the address the
 * visitor lands on, so anything stored separately would never reach it.
 *
 * That makes the builder a two-way transform — write the fields onto the URL on
 * save, read them back off it when the link is opened for editing.
 */

export const UTM_KEYS = [
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_term',
  'utm_content',
] as const

export type UtmKey = (typeof UTM_KEYS)[number]
export type UtmParams = Record<UtmKey, string>

export const UTM_FIELDS: Array<{ key: UtmKey; label: string; placeholder: string; hint: string }> =
  [
    {
      key: 'utm_source',
      label: 'Source',
      placeholder: 'newsletter',
      hint: 'Where the traffic comes from',
    },
    {
      key: 'utm_medium',
      label: 'Medium',
      placeholder: 'email',
      hint: 'The channel it arrives through',
    },
    {
      key: 'utm_campaign',
      label: 'Campaign',
      placeholder: 'spring-sale',
      hint: 'The campaign it belongs to',
    },
    { key: 'utm_term', label: 'Term', placeholder: 'running+shoes', hint: 'Paid keyword, if any' },
    {
      key: 'utm_content',
      label: 'Content',
      placeholder: 'header-cta',
      hint: 'Which creative or placement',
    },
  ]

export function emptyUtm(): UtmParams {
  return { utm_source: '', utm_medium: '', utm_campaign: '', utm_term: '', utm_content: '' }
}

/**
 * Parses a URL, or returns null when it is not one yet. The destination field is
 * edited character by character, so "htt" has to be tolerated rather than
 * thrown on.
 */
function parseUrl(raw: string): URL | null {
  try {
    return new URL(raw.trim())
  } catch {
    return null
  }
}

export function extractUtm(url: string): UtmParams {
  const params = emptyUtm()
  const parsed = parseUrl(url)
  if (!parsed) return params

  for (const key of UTM_KEYS) {
    params[key] = parsed.searchParams.get(key) ?? ''
  }

  return params
}

export function hasUtm(url: string): boolean {
  const parsed = parseUrl(url)
  if (!parsed) return false

  return UTM_KEYS.some((key) => (parsed.searchParams.get(key) ?? '') !== '')
}

/**
 * Writes the non-empty fields onto the URL and removes the empty ones, so
 * clearing a field in the form clears it on the link. Everything else about the
 * URL — path, unrelated query parameters, fragment — is left alone.
 */
export function applyUtm(url: string, params: UtmParams): string {
  const trimmed = url.trim()
  const parsed = parseUrl(trimmed)
  if (!parsed) return trimmed

  let changed = false
  for (const key of UTM_KEYS) {
    const value = params[key]?.trim() ?? ''
    const current = parsed.searchParams.get(key)

    if (value) {
      if (current !== value) {
        parsed.searchParams.set(key, value)
        changed = true
      }
    } else if (current !== null) {
      parsed.searchParams.delete(key)
      changed = true
    }
  }

  // Serialising a URL object normalises it — a bare origin gains a trailing
  // slash, characters get re-escaped. When nothing was actually tagged or
  // untagged, hand the string back exactly as the user typed it rather than
  // rewriting their destination as a side effect of saving.
  return changed ? parsed.toString() : trimmed
}

export function stripUtm(url: string): string {
  return applyUtm(url, emptyUtm())
}
