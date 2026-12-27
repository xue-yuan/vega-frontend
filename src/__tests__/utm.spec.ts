import { describe, expect, it } from 'vite-plus/test'

import { applyUtm, emptyUtm, extractUtm, hasUtm, stripUtm, type UtmParams } from '@/lib/utm'

function utm(overrides: Partial<UtmParams> = {}): UtmParams {
  return { ...emptyUtm(), ...overrides }
}

describe('applyUtm', () => {
  it('appends the filled parameters', () => {
    const result = applyUtm(
      'https://example.com/spring',
      utm({ utm_source: 'newsletter', utm_medium: 'email' }),
    )

    const params = new URL(result).searchParams
    expect(params.get('utm_source')).toBe('newsletter')
    expect(params.get('utm_medium')).toBe('email')
    expect(params.get('utm_campaign')).toBeNull()
  })

  it('keeps the path, existing query and fragment intact', () => {
    const result = applyUtm('https://example.com/a/b?ref=x#section', utm({ utm_source: 'twitter' }))
    const parsed = new URL(result)

    expect(parsed.pathname).toBe('/a/b')
    expect(parsed.searchParams.get('ref')).toBe('x')
    expect(parsed.hash).toBe('#section')
    expect(parsed.searchParams.get('utm_source')).toBe('twitter')
  })

  it('replaces a parameter that is already there rather than duplicating it', () => {
    const result = applyUtm('https://example.com/?utm_source=old', utm({ utm_source: 'new' }))

    expect(result.match(/utm_source/g)).toHaveLength(1)
    expect(new URL(result).searchParams.get('utm_source')).toBe('new')
  })

  it('removes a parameter the user cleared', () => {
    const result = applyUtm('https://example.com/?utm_source=old&keep=1', emptyUtm())

    expect(new URL(result).searchParams.get('utm_source')).toBeNull()
    expect(new URL(result).searchParams.get('keep')).toBe('1')
  })

  it('trims whitespace-only values instead of writing empty parameters', () => {
    const result = applyUtm(
      'https://example.com/',
      utm({ utm_source: '   ', utm_medium: ' email ' }),
    )

    expect(new URL(result).searchParams.get('utm_source')).toBeNull()
    expect(new URL(result).searchParams.get('utm_medium')).toBe('email')
  })

  it('leaves a URL byte-for-byte alone when nothing changes', () => {
    // Round-tripping through the URL object would add a trailing slash, which
    // would silently rewrite the user's destination on every save.
    expect(applyUtm('https://example.com', emptyUtm())).toBe('https://example.com')
    expect(applyUtm('https://example.com/a?b=1', emptyUtm())).toBe('https://example.com/a?b=1')
    expect(applyUtm('https://example.com/?utm_source=x', utm({ utm_source: 'x' }))).toBe(
      'https://example.com/?utm_source=x',
    )
  })

  it('returns a half-typed URL untouched', () => {
    expect(applyUtm('htt', utm({ utm_source: 'x' }))).toBe('htt')
    expect(applyUtm('  ', utm({ utm_source: 'x' }))).toBe('')
  })
})

describe('extractUtm', () => {
  it('reads the parameters back off a URL', () => {
    const params = extractUtm('https://example.com/?utm_source=fb&utm_campaign=launch&other=1')

    expect(params.utm_source).toBe('fb')
    expect(params.utm_campaign).toBe('launch')
    expect(params.utm_medium).toBe('')
  })

  it('round-trips with applyUtm', () => {
    const original = utm({ utm_source: 'newsletter', utm_content: 'header-cta' })
    expect(extractUtm(applyUtm('https://example.com/x', original))).toEqual(original)
  })

  it('yields empty fields for an unparseable URL', () => {
    expect(extractUtm('not a url')).toEqual(emptyUtm())
  })
})

describe('hasUtm', () => {
  it('detects any tagged parameter', () => {
    expect(hasUtm('https://example.com/?utm_medium=email')).toBe(true)
    expect(hasUtm('https://example.com/?ref=x')).toBe(false)
    expect(hasUtm('https://example.com/?utm_source=')).toBe(false)
    expect(hasUtm('nonsense')).toBe(false)
  })
})

describe('stripUtm', () => {
  it('removes every tagged parameter and leaves the rest', () => {
    const result = stripUtm('https://example.com/p?utm_source=a&utm_term=b&page=2')

    expect(hasUtm(result)).toBe(false)
    expect(new URL(result).searchParams.get('page')).toBe('2')
  })
})
