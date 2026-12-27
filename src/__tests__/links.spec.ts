import { describe, expect, it } from 'vite-plus/test'

import {
  buildCreatePayload,
  buildUpdatePayload,
  destinationWithUtm,
  emptyLinkForm,
  linkPath,
  linkStatus,
  linkToForm,
  linkUrl,
  shortLinkUrl,
  type ShortLink,
} from '@/lib/links'

function makeLink(overrides: Partial<ShortLink> = {}): ShortLink {
  return {
    id: 1,
    original_url: 'https://example.com',
    hash: 'abc1234',
    has_password: false,
    is_one_time: false,
    is_active: true,
    is_ab_test: false,
    is_geo_targeted: false,
    created_at: '2026-08-01T00:00:00Z',
    ...overrides,
  }
}

describe('shortLinkUrl', () => {
  it('uses the anonymous prefix when the user has no route ID', () => {
    expect(shortLinkUrl('abc1234', null)).toMatch(/\/r\/abc1234$/)
  })

  it('uses the member route when a route ID is set', () => {
    expect(shortLinkUrl('abc1234', 'alice')).toMatch(/\/@alice\/abc1234$/)
  })
})

describe('linkStatus', () => {
  it('reports a burned one-time link', () => {
    expect(linkStatus(makeLink({ is_one_time: true, is_active: false }))).toBe('burned')
  })

  it('distinguishes a manually paused link from a burned one', () => {
    expect(linkStatus(makeLink({ is_active: false }))).toBe('paused')
  })

  it('reports an expired link that is still active', () => {
    expect(linkStatus(makeLink({ expires_at: '2020-01-01T00:00:00Z' }))).toBe('expired')
  })

  it('reports an active link with a future expiry', () => {
    expect(linkStatus(makeLink({ expires_at: '2099-01-01T00:00:00Z' }))).toBe('active')
  })
})

describe('buildCreatePayload', () => {
  it('omits optional fields whose feature toggle is off', () => {
    const form = emptyLinkForm()
    form.originalUrl = '  https://example.com  '
    form.ogTitle = 'ignored because enableOg is false'
    form.password = 'ignored because enablePassword is false'

    const payload = buildCreatePayload(form)

    expect(payload.original_url).toBe('https://example.com')
    expect(payload).not.toHaveProperty('og_title')
    expect(payload).not.toHaveProperty('password')
  })

  it('drops blank A/B rows and coerces weights to numbers', () => {
    const form = emptyLinkForm()
    form.originalUrl = 'https://example.com'
    form.isABTest = true
    form.abDestinations = [
      { url: ' https://a.example ', weight: '70' as unknown as number },
      { url: '', weight: 30 },
      { url: 'https://b.example', weight: 30 },
    ]

    expect(buildCreatePayload(form).ab_destinations).toEqual([
      { url: 'https://a.example', weight: 70 },
      { url: 'https://b.example', weight: 30 },
    ])
  })

  it('upper-cases country codes and drops incomplete geo rules', () => {
    const form = emptyLinkForm()
    form.originalUrl = 'https://example.com'
    form.isGeoTargeted = true
    form.geoRules = [
      { country_code: 'tw', url: 'https://tw.example' },
      { country_code: 'jp', url: '' },
      { country_code: '', url: 'https://orphan.example' },
    ]

    expect(buildCreatePayload(form).geo_rules).toEqual([
      { country_code: 'TW', url: 'https://tw.example' },
    ])
  })
})

describe('buildUpdatePayload', () => {
  it('sends empty strings for disabled features so stale values are cleared', () => {
    const form = emptyLinkForm()
    form.originalUrl = 'https://example.com'
    form.ogTitle = 'stale'
    form.iosUrl = 'https://stale.example'
    // Both toggles off: the server treats "" as "set this column to NULL".
    form.enableOg = false
    form.enableDevice = false

    const payload = buildUpdatePayload(form)

    expect(payload.og_title).toBe('')
    expect(payload.ios_url).toBe('')
    expect(payload.clear_expiration).toBe(true)
  })

  it('carries the new destination URL', () => {
    const form = linkToForm(makeLink({ original_url: 'https://old.example' }))
    form.originalUrl = 'https://new.example'

    expect(buildUpdatePayload(form).original_url).toBe('https://new.example')
  })

  it('omits the password when left blank so the existing one survives', () => {
    const form = linkToForm(makeLink({ has_password: true }))

    const payload = buildUpdatePayload(form)

    expect(payload).not.toHaveProperty('password')
    expect(payload.clear_password).toBe(false)
  })

  it('clears the password when the clear flag is set', () => {
    const form = linkToForm(makeLink({ has_password: true }))
    form.clearPassword = true
    form.password = 'typed but should be ignored'

    const payload = buildUpdatePayload(form)

    expect(payload).not.toHaveProperty('password')
    expect(payload.clear_password).toBe(true)
  })
})

describe('linkToForm', () => {
  it('turns an expiry into the local value a datetime-local input expects', () => {
    const form = linkToForm(makeLink({ expires_at: '2026-08-20T15:30:00Z' }))

    expect(form.enableExpiration).toBe(true)
    expect(form.expiresAt).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/)
  })

  it('enables the OG toggle when any OG field is present', () => {
    expect(linkToForm(makeLink({ og_image: 'https://img.example/a.png' })).enableOg).toBe(true)
    expect(linkToForm(makeLink()).enableOg).toBe(false)
  })

  it('pads A/B destinations to two rows so the form is usable', () => {
    expect(linkToForm(makeLink()).abDestinations).toHaveLength(2)
  })
})

describe('buildUpdatePayload password handling', () => {
  it('clears the password when the feature toggle is switched off', () => {
    const form = linkToForm(makeLink({ has_password: true }))
    form.enablePassword = false

    const payload = buildUpdatePayload(form)

    expect(payload.clear_password).toBe(true)
    expect(payload).not.toHaveProperty('password')
  })

  it('sends a new password when one is typed with the toggle on', () => {
    const form = linkToForm(makeLink({ has_password: true }))
    form.password = 'hunter2'

    const payload = buildUpdatePayload(form)

    expect(payload.clear_password).toBe(false)
    expect(payload.password).toBe('hunter2')
  })
})

describe('linkUrl and linkPath', () => {
  it('uses the custom domain when the link has one', () => {
    const link = makeLink({ hash: 'spring', domain: 'go.acme.com', domain_id: 3 })

    // The /@route form does not resolve a domain link, so the host has to win
    // even when the owner also has a route ID.
    expect(linkUrl(link, 'alice')).toBe('https://go.acme.com/spring')
    expect(linkPath(link, 'alice')).toBe('go.acme.com/spring')
  })

  it('falls back to the route or anonymous namespace', () => {
    const link = makeLink({ hash: 'spring' })

    expect(linkUrl(link, 'alice')).toBe(shortLinkUrl('spring', 'alice'))
    expect(linkPath(link, 'alice')).toBe('/@alice/spring')
    expect(linkPath(link, null)).toBe('/r/spring')
  })
})

describe('organisational fields', () => {
  it('sends the domain, folder and tags on create only when they are set', () => {
    const bare = buildCreatePayload(emptyLinkForm())
    expect(bare).not.toHaveProperty('domain_id')
    expect(bare).not.toHaveProperty('folder_id')
    expect(bare).not.toHaveProperty('tag_ids')

    const form = emptyLinkForm()
    form.originalUrl = 'https://example.com'
    form.domainId = 3
    form.folderId = 7
    form.tagIds = [1, 2]

    const payload = buildCreatePayload(form)
    expect(payload.domain_id).toBe(3)
    expect(payload.folder_id).toBe(7)
    expect(payload.tag_ids).toEqual([1, 2])
  })

  it('clears the domain and folder on update when they are unset', () => {
    // Omitting them would leave the previous domain in place, exactly like the
    // other optional fields the update endpoint treats as "clear me".
    const payload = buildUpdatePayload(emptyLinkForm())

    expect(payload.clear_domain).toBe(true)
    expect(payload.clear_folder).toBe(true)
    expect(payload.tag_ids).toEqual([])
    expect(payload).not.toHaveProperty('domain_id')
  })

  it('reads the domain, folder and tags back into the form', () => {
    const form = linkToForm(
      makeLink({
        domain_id: 3,
        domain: 'go.acme.com',
        folder_id: 7,
        tags: [
          { id: 1, name: 'launch', color: 'emerald' },
          { id: 2, name: 'paid', color: 'sky' },
        ],
      }),
    )

    expect(form.domainId).toBe(3)
    expect(form.folderId).toBe(7)
    expect(form.tagIds).toEqual([1, 2])
  })
})

describe('UTM tags on the destination', () => {
  it('writes the enabled tags into the destination that is sent', () => {
    const form = emptyLinkForm()
    form.originalUrl = 'https://example.com/spring'
    form.enableUtm = true
    form.utm.utm_source = 'newsletter'
    form.utm.utm_campaign = 'spring-sale'

    const sent = new URL(buildCreatePayload(form).original_url as string)
    expect(sent.searchParams.get('utm_source')).toBe('newsletter')
    expect(sent.searchParams.get('utm_campaign')).toBe('spring-sale')
  })

  it('strips the tags again when the feature is switched off', () => {
    const form = linkToForm(makeLink({ original_url: 'https://example.com/?utm_source=x&keep=1' }))
    expect(form.enableUtm).toBe(true)
    expect(form.utm.utm_source).toBe('x')

    form.enableUtm = false
    const stripped = new URL(destinationWithUtm(form))
    expect(stripped.searchParams.get('utm_source')).toBeNull()
    expect(stripped.searchParams.get('keep')).toBe('1')
  })

  it('leaves an untagged destination exactly as typed', () => {
    const form = emptyLinkForm()
    form.originalUrl = 'https://example.com'

    expect(destinationWithUtm(form)).toBe('https://example.com')
  })
})
