import { describe, expect, it } from 'vitest'
import { matchRoute } from './router'

describe('matchRoute', () => {
  it('maps the app paths', () => {
    expect(matchRoute('/')).toEqual({ name: 'landing' })
    expect(matchRoute('/crear')).toEqual({ name: 'editor' })
    expect(matchRoute('/explorar')).toEqual({ name: 'explore' })
    expect(matchRoute('/explore/')).toEqual({ name: 'explore' })
    expect(matchRoute('/perfil')).toEqual({ name: 'me' })
    expect(matchRoute('/admin')).toEqual({ name: 'admin' })
    expect(matchRoute('/auth/callback')).toEqual({ name: 'authCallback' })
    expect(matchRoute('/privacidad')).toEqual({ name: 'privacy' })
    expect(matchRoute('/privacy')).toEqual({ name: 'privacy' })
  })
  it('reads sticker ids and usernames', () => {
    expect(matchRoute('/s/0D1B2A3C-0000-4000-8000-00000000000A')).toEqual({ name: 'sticker', id: '0d1b2a3c-0000-4000-8000-00000000000a' })
    expect(matchRoute('/u/Ana_Test')).toEqual({ name: 'profile', username: 'ana_test' })
  })
  it('falls back to the landing for unknown or malformed paths', () => {
    expect(matchRoute('/s/not-a-uuid')).toEqual({ name: 'landing' })
    expect(matchRoute('/u')).toEqual({ name: 'landing' })
    expect(matchRoute('/whatever')).toEqual({ name: 'landing' })
  })
})
