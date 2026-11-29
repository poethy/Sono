import { useEffect, useState } from 'react'
import App from './App'
import { LangProvider } from './i18n'
import { Landing } from './landing/Landing'

const EDITOR_PATH = '/crear'

/** Tiny router: the landing lives at "/" and the editor at "/crear". */
export default function Root() {
  const [path, setPath] = useState(() => window.location.pathname)

  useEffect(() => {
    const onPop = () => setPath(window.location.pathname)
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  const navigate = (to: string) => {
    if (to !== window.location.pathname) window.history.pushState(null, '', to)
    setPath(to)
    window.scrollTo(0, 0)
  }

  return (
    <LangProvider>
      {path.startsWith(EDITOR_PATH) ? <App onHome={() => navigate('/')} /> : <Landing onCreate={() => navigate(EDITOR_PATH)} />}
    </LangProvider>
  )
}
