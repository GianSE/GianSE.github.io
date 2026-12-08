import { Link } from 'react-router-dom';
import { useSeo } from '@/hooks/useSeo';
import { useLocale } from '@/hooks/useLocale';
import { STRINGS } from '@/i18n/strings';
import { SITE } from '@/data/site';
import { formatMonthYear } from '@/utils/format';
import {
  getAbout,
  getExperiences,
  getFeaturedProjects,
  localizeAbout,
  localizeExperience,
  localizeProject,
} from '@/services/content.service';
import type { Experience } from '@/types/content';
import { Icon, type IconName } from '@/components/Icon/Icon';
import styles from './CurriculoPage.module.css';

/**
 * Currículo de 1 página, também usado para gerar o PDF (scripts/generate-cv-pdf.mjs).
 *
 * Leitura por ATS e IA: o HTML segue a ordem de leitura (cabeçalho, coluna
 * principal, depois a lateral). A lateral só aparece à esquerda pelo CSS grid,
 * então o texto extraído do PDF sai na ordem certa. Nada de barras de nível,
 * texto em imagem ou informação só em ícone.
 */

const MAX_PROJECTS = 3;
const MAX_PROJECT_TECH = 4;

const hostOf = (url: string) => url.replace(/^https?:\/\//, '').replace(/\/$/, '');

interface EntryProps { exp: Experience; locale: 'pt' | 'en'; current: string; }

function Entry({ exp, locale, current }: EntryProps) {
  const bullets = exp.cvHighlights ?? exp.highlights;
  return (
    <div className={styles.entry}>
      <div className={styles.entryHead}>
        <h3 className={styles.entryTitle}>{exp.role}</h3>
        <span className={styles.entryDate}>
          {formatMonthYear(exp.startDate, locale)} - {exp.current ? current : formatMonthYear(exp.endDate, locale)}
        </span>
      </div>
      <p className={styles.entryOrg}>{exp.organization}</p>
      {bullets.length > 0 && (
        <ul className={styles.bullets}>
          {bullets.map((h) => <li key={h}>{h}</li>)}
        </ul>
      )}
    </div>
  );
}

interface ContactItemProps { icon: IconName; href: string; label: string; external?: boolean; }

function ContactItem({ icon, href, label, external }: ContactItemProps) {
  return (
    <li className={styles.contactItem}>
      <Icon name={icon} size={13} className={styles.contactIcon} />
      <a href={href} target={external ? '_blank' : undefined} rel={external ? 'noopener noreferrer' : undefined}>
        {label}
      </a>
    </li>
  );
}

export default function CurriculoPage() {
  const { locale } = useLocale();
  const t = STRINGS[locale];
  useSeo({ title: t.cv.seoTitle, path: '/curriculo' });

  const aboutRaw = getAbout();
  const about = aboutRaw ? localizeAbout(aboutRaw, locale) : undefined;

  // Filtra pelo campo em pt (estável independente do idioma) antes de localizar.
  const allExperiences = getExperiences();
  const education = allExperiences
    .filter((e) => e.area === 'Formação')
    .map((e) => localizeExperience(e, locale));
  const workExperience = allExperiences
    .filter((e) => e.area !== 'Formação')
    .map((e) => localizeExperience(e, locale));
  const projects = getFeaturedProjects()
    .slice(0, MAX_PROJECTS)
    .map((p) => localizeProject(p, locale));

  return (
    <div className={`container ${styles.page}`}>
      <div className={`${styles.toolbar} no-print`}>
        <Link to="/" className={styles.backLink}>{t.cv.backToPortfolio}</Link>
        <a
          href={`/cv-${locale}.pdf`}
          download={`Gian-Pedro-Rodrigues-Curriculo-${locale.toUpperCase()}.pdf`}
          className={styles.printBtn}
        >
          <Icon name="download" size={16} />
          {t.cv.downloadPdf}
        </a>
      </div>

      <article className={styles.sheet}>
        <header className={styles.header}>
          <h1 className={styles.name}>{SITE.name}</h1>
          {about?.headline && <p className={styles.tagline}>{about.headline}</p>}
          <ul className={styles.contacts}>
            <ContactItem icon="mail" href={`mailto:${SITE.email}`} label={SITE.email} />
            <ContactItem icon="phone" href={`tel:${SITE.phone.replace(/[^\d+]/g, '')}`} label={SITE.phone} />
            <ContactItem icon="link" href={SITE.url} label={hostOf(SITE.url)} external />
            <ContactItem icon="linkedin" href={SITE.linkedinUrl} label={hostOf(SITE.linkedinUrl).replace(/^www\./, '')} external />
            <ContactItem icon="github" href={SITE.githubUrl} label={hostOf(SITE.githubUrl)} external />
          </ul>
        </header>

        <div className={styles.body}>
          <div className={styles.main}>
            {about?.cvSummary && (
              <section className={styles.section}>
                <h2>{t.cv.summary}</h2>
                <p className={styles.text}>{about.cvSummary}</p>
              </section>
            )}

            {workExperience.length > 0 && (
              <section className={styles.section}>
                <h2>{t.cv.experience}</h2>
                {workExperience.map((e) => <Entry key={e.slug} exp={e} locale={locale} current={t.timeline.current} />)}
              </section>
            )}

            {education.length > 0 && (
              <section className={styles.section}>
                <h2>{t.cv.education}</h2>
                {education.map((e) => <Entry key={e.slug} exp={e} locale={locale} current={t.timeline.current} />)}
              </section>
            )}

            {projects.length > 0 && (
              <section className={styles.section}>
                <h2>{t.cv.projects}</h2>
                <ul className={styles.projects}>
                  {projects.map((p) => {
                    const url = p.demo || p.github;
                    return (
                      <li key={p.slug}>
                        <strong>{p.title}</strong>: {p.summary || p.description}
                        <span className={styles.projectMeta}>
                          {p.technologies.slice(0, MAX_PROJECT_TECH).join(', ')}
                          {url && <> | <a href={url} target="_blank" rel="noopener noreferrer">{hostOf(url)}</a></>}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </section>
            )}
          </div>

          <aside className={styles.side}>
            {about?.skills && about.skills.length > 0 && (
              <section className={styles.section}>
                <h2>{t.cv.skills}</h2>
                {about.skills.map((cat) => (
                  <div key={cat.name} className={styles.skillGroup}>
                    <h3>{cat.name}</h3>
                    <p>{cat.items.map((i) => i.name).join(', ')}</p>
                  </div>
                ))}
              </section>
            )}

            {about?.languages && about.languages.length > 0 && (
              <section className={styles.section}>
                <h2>{t.cv.languages}</h2>
                <ul className={styles.languages}>
                  {about.languages.map((l) => (
                    <li key={l.name}><strong>{l.name}</strong>: {l.level}</li>
                  ))}
                </ul>
              </section>
            )}
          </aside>
        </div>
      </article>
    </div>
  );
}
