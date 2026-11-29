import { useT } from '../../i18n'
import { legalText } from '../../i18n/legal'
import { REPO_URL } from '../../lib/credits'
import { Link } from '../../lib/router'
import { Page } from '../ui'

/** /privacidad: the privacy policy (also linked from Google's OAuth consent screen). */
export function PrivacyPage() {
  const t = useT(legalText)
  return (
    <Page>
      <article className="mx-auto max-w-2xl">
        <Link to="/" className="mb-6 inline-block text-sm font-medium text-stone-500 hover:underline">
          {t.back}
        </Link>
        <h1 className="font-display text-[44px] leading-[0.9] font-extrabold tracking-[-0.04em] sm:text-[60px]">{t.title}</h1>
        <p className="mt-3 text-sm text-stone-500">{t.updated}</p>
        <p className="mt-6 text-[17px] leading-relaxed text-stone-700 dark:text-stone-300">{t.intro}</p>
        {t.sections.map((s) => (
          <section key={s.title} className="mt-10">
            <h2 className="font-display text-[24px] font-bold tracking-[-0.02em]">{s.title}</h2>
            {s.paragraphs.map((p, i) => (
              <p key={i} className="mt-3 leading-relaxed text-stone-700 dark:text-stone-300">
                {p}
              </p>
            ))}
          </section>
        ))}
        <a href={`${REPO_URL}/issues`} target="_blank" rel="noopener" className="btn-primary mt-10">
          {t.contact} ↗
        </a>
      </article>
    </Page>
  )
}
