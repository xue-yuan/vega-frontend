import { api } from '@/lib/api'
import type { Tag } from '@/lib/organize'
import { applyUtm, emptyUtm, extractUtm, hasUtm, stripUtm, type UtmParams } from '@/lib/utm'

export interface ABDestination {
  url: string
  weight: number
}

export interface GeoRule {
  country_code: string
  url: string
}

export interface ShortLink {
  id: number
  original_url: string
  hash: string
  has_password: boolean
  og_title?: string | null
  og_description?: string | null
  og_image?: string | null
  expires_at?: string | null
  is_one_time: boolean
  is_active: boolean
  fallback_url?: string | null
  is_ab_test: boolean
  ab_destinations?: ABDestination[]
  ios_url?: string | null
  android_url?: string | null
  desktop_url?: string | null
  is_geo_targeted: boolean
  geo_rules?: GeoRule[]
  /** Set when the link is served from a custom domain rather than /@route. */
  domain_id?: number | null
  domain?: string | null
  folder_id?: number | null
  tags?: Tag[]
  created_at: string
}

export interface DistributionItem {
  name: string
  value: number
}

export interface LinkAnalytics {
  /** Lifetime; every other figure below is scoped to window_days. */
  total_clicks: number
  window_clicks: number
  window_days: number
  clicks_trend: Array<{ date: string; count: number }>
  referrers: DistributionItem[]
  browsers: DistributionItem[]
  oss: DistributionItem[]
  countries: DistributionItem[]
  devices: DistributionItem[]
  destinations: DistributionItem[]
}

export const ANALYTICS_WINDOWS = [7, 30, 90] as const
export type AnalyticsWindow = (typeof ANALYTICS_WINDOWS)[number]

/**
 * The editable shape behind both the create form and the edit dialog. Keeping
 * one model for both is what lets the option fields be a single component
 * instead of two near-identical copies.
 */
export interface LinkForm {
  originalUrl: string
  customHash: string
  enablePassword: boolean
  password: string
  clearPassword: boolean
  enableOg: boolean
  ogTitle: string
  ogDescription: string
  ogImage: string
  enableExpiration: boolean
  expiresAt: string
  clearExpiration: boolean
  enableOneTime: boolean
  fallbackUrl: string
  isABTest: boolean
  abDestinations: ABDestination[]
  enableDevice: boolean
  iosUrl: string
  androidUrl: string
  desktopUrl: string
  isGeoTargeted: boolean
  geoRules: GeoRule[]
  enableUtm: boolean
  utm: UtmParams
  domainId: number | null
  folderId: number | null
  tagIds: number[]
}

function defaultABDestinations(): ABDestination[] {
  return [
    { url: '', weight: 50 },
    { url: '', weight: 50 },
  ]
}

export function emptyLinkForm(): LinkForm {
  return {
    originalUrl: '',
    customHash: '',
    enablePassword: false,
    password: '',
    clearPassword: false,
    enableOg: false,
    ogTitle: '',
    ogDescription: '',
    ogImage: '',
    enableExpiration: false,
    expiresAt: '',
    clearExpiration: false,
    enableOneTime: false,
    fallbackUrl: '',
    isABTest: false,
    abDestinations: defaultABDestinations(),
    enableDevice: false,
    iosUrl: '',
    androidUrl: '',
    desktopUrl: '',
    isGeoTargeted: false,
    geoRules: [],
    enableUtm: false,
    utm: emptyUtm(),
    domainId: null,
    folderId: null,
    tagIds: [],
  }
}

/** `datetime-local` needs a local-time `YYYY-MM-DDTHH:mm`, not an ISO string. */
function toDateTimeLocal(iso: string): string {
  const date = new Date(iso)
  const offsetMs = date.getTime() - date.getTimezoneOffset() * 60_000
  return new Date(offsetMs).toISOString().slice(0, 16)
}

export function linkToForm(link: ShortLink): LinkForm {
  return {
    ...emptyLinkForm(),
    originalUrl: link.original_url,
    customHash: link.hash,
    enablePassword: link.has_password,
    enableOg: !!(link.og_title || link.og_description || link.og_image),
    ogTitle: link.og_title ?? '',
    ogDescription: link.og_description ?? '',
    ogImage: link.og_image ?? '',
    enableExpiration: !!link.expires_at,
    expiresAt: link.expires_at ? toDateTimeLocal(link.expires_at) : '',
    enableOneTime: link.is_one_time,
    fallbackUrl: link.fallback_url ?? '',
    isABTest: link.is_ab_test,
    abDestinations: link.ab_destinations?.length
      ? link.ab_destinations.map((d) => ({ url: d.url, weight: d.weight }))
      : defaultABDestinations(),
    enableDevice: !!(link.ios_url || link.android_url || link.desktop_url),
    iosUrl: link.ios_url ?? '',
    androidUrl: link.android_url ?? '',
    desktopUrl: link.desktop_url ?? '',
    isGeoTargeted: link.is_geo_targeted,
    geoRules: link.geo_rules?.length
      ? link.geo_rules.map((r) => ({ country_code: r.country_code, url: r.url }))
      : [],
    // UTM tags live in the destination URL, so the form reads them back out of
    // it rather than from a field of their own.
    enableUtm: hasUtm(link.original_url),
    utm: extractUtm(link.original_url),
    domainId: link.domain_id ?? null,
    folderId: link.folder_id ?? null,
    tagIds: link.tags?.map((t) => t.id) ?? [],
  }
}

/**
 * The destination as it will actually be stored: with the UTM fields written
 * on, or with them stripped back off when the user switched the feature off.
 */
export function destinationWithUtm(form: LinkForm): string {
  const url = form.originalUrl.trim()
  // Switching the feature off has to strip the tags, not merely stop writing
  // them — otherwise the previous campaign stays live on the link.
  return form.enableUtm ? applyUtm(url, form.utm) : stripUtm(url)
}

function cleanABDestinations(form: LinkForm): ABDestination[] {
  return form.abDestinations
    .filter((d) => d.url.trim() !== '')
    .map((d) => ({ url: d.url.trim(), weight: Number(d.weight) }))
}

function cleanGeoRules(form: LinkForm): GeoRule[] {
  return form.geoRules
    .filter((r) => r.country_code.trim() !== '' && r.url.trim() !== '')
    .map((r) => ({ country_code: r.country_code.trim().toUpperCase(), url: r.url.trim() }))
}

export function buildCreatePayload(form: LinkForm): Record<string, unknown> {
  const payload: Record<string, unknown> = {
    original_url: destinationWithUtm(form),
    is_one_time: form.enableOneTime,
    is_ab_test: form.isABTest,
    is_geo_targeted: form.isGeoTargeted,
  }

  if (form.domainId !== null) payload.domain_id = form.domainId
  if (form.folderId !== null) payload.folder_id = form.folderId
  if (form.tagIds.length) payload.tag_ids = form.tagIds

  if (form.customHash.trim()) payload.custom_hash = form.customHash.trim()
  if (form.enablePassword && form.password) payload.password = form.password

  if (form.enableOg) {
    if (form.ogTitle.trim()) payload.og_title = form.ogTitle.trim()
    if (form.ogDescription.trim()) payload.og_description = form.ogDescription.trim()
    if (form.ogImage.trim()) payload.og_image = form.ogImage.trim()
  }

  if (form.enableExpiration && form.expiresAt) {
    payload.expires_at = new Date(form.expiresAt).toISOString()
  }
  if (form.fallbackUrl.trim()) payload.fallback_url = form.fallbackUrl.trim()

  if (form.isABTest) payload.ab_destinations = cleanABDestinations(form)

  if (form.enableDevice) {
    if (form.iosUrl.trim()) payload.ios_url = form.iosUrl.trim()
    if (form.androidUrl.trim()) payload.android_url = form.androidUrl.trim()
    if (form.desktopUrl.trim()) payload.desktop_url = form.desktopUrl.trim()
  }

  if (form.isGeoTargeted) payload.geo_rules = cleanGeoRules(form)

  return payload
}

/**
 * The update endpoint treats an empty string as "clear this column", so every
 * optional field is sent on every save — omitting one would leave a stale value
 * behind after the user switches a feature off.
 */
export function buildUpdatePayload(form: LinkForm): Record<string, unknown> {
  // Switching a feature off has to clear it, not just stop sending it —
  // otherwise the old password/expiry/OG values stay live on the link.
  const clearPassword = form.clearPassword || !form.enablePassword

  const payload: Record<string, unknown> = {
    original_url: destinationWithUtm(form),
    clear_password: clearPassword,
    // Sent on every save for the same reason the other optional fields are:
    // omitting them would leave the previous domain or folder in place.
    clear_domain: form.domainId === null,
    clear_folder: form.folderId === null,
    tag_ids: form.tagIds,
    og_title: form.enableOg ? form.ogTitle.trim() : '',
    og_description: form.enableOg ? form.ogDescription.trim() : '',
    og_image: form.enableOg ? form.ogImage.trim() : '',
    clear_expiration: form.clearExpiration || !form.enableExpiration,
    is_one_time: form.enableOneTime,
    fallback_url: form.fallbackUrl.trim(),
    is_ab_test: form.isABTest,
    ab_destinations: form.isABTest ? cleanABDestinations(form) : [],
    ios_url: form.enableDevice ? form.iosUrl.trim() : '',
    android_url: form.enableDevice ? form.androidUrl.trim() : '',
    desktop_url: form.enableDevice ? form.desktopUrl.trim() : '',
    is_geo_targeted: form.isGeoTargeted,
    geo_rules: form.isGeoTargeted ? cleanGeoRules(form) : [],
  }

  if (form.domainId !== null) payload.domain_id = form.domainId
  if (form.folderId !== null) payload.folder_id = form.folderId

  if (!clearPassword && form.password) payload.password = form.password

  if (!payload.clear_expiration && form.expiresAt) {
    payload.expires_at = new Date(form.expiresAt).toISOString()
  }

  return payload
}

/**
 * A member's links only resolve under their route ID; the anonymous /r/ prefix
 * is for links created without an account.
 */
export function shortLinkUrl(hash: string, routeId?: string | null): string {
  return routeId ? `${api.baseUrl}/@${routeId}/${hash}` : `${api.baseUrl}/r/${hash}`
}

/**
 * A link on a custom domain is only reachable through that host — the /@route
 * form does not resolve it — so the domain wins whenever one is set.
 */
export function linkUrl(link: ShortLink, routeId?: string | null): string {
  return link.domain ? `https://${link.domain}/${link.hash}` : shortLinkUrl(link.hash, routeId)
}

/** The short, human-readable form shown on a link card. */
export function linkPath(link: ShortLink, routeId?: string | null): string {
  if (link.domain) return `${link.domain}/${link.hash}`
  return `/${routeId ? `@${routeId}` : 'r'}/${link.hash}`
}

export function linkStatus(link: ShortLink): 'burned' | 'paused' | 'expired' | 'active' {
  if (link.is_one_time && !link.is_active) return 'burned'
  if (!link.is_active) return 'paused'
  if (link.expires_at && new Date(link.expires_at) < new Date()) return 'expired'
  return 'active'
}
