import App from './App'
import { Admin } from './community/pages/Admin'
import { Explore } from './community/pages/Explore'
import { MyProfile } from './community/pages/MyProfile'
import { ProfilePage } from './community/pages/ProfilePage'
import { PrivacyPage } from './community/pages/PrivacyPage'
import { StickerPage } from './community/pages/StickerPage'
import { AuthCallback, AuthProvider } from './community/auth'
import { supabase } from './community/supabase'
import { Notice, Page } from './community/ui'
import { LangProvider, useT } from './i18n'
import { communityText } from './i18n/community'
import { Landing } from './landing/Landing'
import { matchRoute, navigate, usePath, type Route } from './lib/router'

/** Community pages need the backend; without it they say so instead of failing. */
function Unavailable() {
  const t = useT(communityText)
  return (
    <Page>
      <Notice>{t.unavailable}</Notice>
    </Page>
  )
}

function Screen({ route }: { route: Route }) {
  switch (route.name) {
    case 'landing':
      return <Landing onCreate={() => navigate('/crear')} />
    case 'editor':
      return <App onHome={() => navigate('/')} />
    case 'privacy':
      return <PrivacyPage />
    default:
      if (!supabase) return <Unavailable />
  }
  switch (route.name) {
    case 'explore':
      return <Explore />
    case 'sticker':
      return <StickerPage id={route.id} />
    case 'profile':
      return <ProfilePage username={route.username} />
    case 'me':
      return <MyProfile />
    case 'admin':
      return <Admin />
    case 'authCallback':
      return <AuthCallback />
  }
}

export default function Root() {
  const route = matchRoute(usePath())
  return (
    <LangProvider>
      <AuthProvider>
        <Screen route={route} />
      </AuthProvider>
    </LangProvider>
  )
}
