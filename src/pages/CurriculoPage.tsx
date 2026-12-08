import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useSeo } from '@/hooks/useSeo';
import { useLocale } from '@/hooks/useLocale';
import { STRINGS } from '@/i18n/strings';
import { formatMonthYear } from '@/utils/format';
import { buildMasterCv } from '@/cv/master';
import { getAbout } from '@/services/content.service';
import { buildView, decodeSpec, encodeSpec, estimatePageFill, fullSpec } from '@/cv/spec';
import type { CvSpec, Lang, ViewEntry } from '@/cv/types';
import { CvBuilder } from '@/components/CvBuilder/CvBuilder';
import { Icon, type IconName } from '@/components/Icon/Icon';
import defaultSpecs from '../../content/cv/padrao.json';
import styles from './CurriculoPage.module.css';

/**
 * /curriculo: o currículo mestre (tudo o que já foi feito) e as versões
 * montadas para cada vaga.
 *
 *   /curriculo            mestre completo
 *   /curriculo?v=padrao   versão de 1 página (content/cv/padrao.json), a do PDF publicado
 *   /curriculo?v=<código> versão montada (pelo painel "Montar" ou pelo MCP)
 *
 * Leitura por ATS e IA: uma coluna, texto real e nada posicionado por cima.
 */

const hostOf = (url: string) => url.replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/$/, '');

interface EntryProps { entry: ViewEntry; lang: Lang; }

function Entry({ entry, lang }: EntryProps) {
  return (
    <div className={styles.entry}>
      <div className={styles.entryHead}>
        <span className={styles.entryTitle}>
          {entry.role}
          <span className={styles.entryOrg}> | {entry.organization}</span>
        </span>
        <span className={styles.entryDate}>
          {formatMonthYear(entry.start, lang)} - {entry.current ? STRINGS[lang].timeline.current : formatMonthYear(entry.end, lang)}
        </span>
      </div>
      {entry.description && <p className={styles.entryDesc}>{entry.description}</p>}
      {entry.bullets.length > 0 && (
        <ul className={styles.entryHighlights}>
          {entry.bullets.map((b) => <li key={b.id}>{b.text}</li>)}
        </ul>
      )}
    </div>
  );
}

interface ContactItemProps { icon: IconName; href: string; label: string; external?: boolean; }

function ContactItem({ icon, href, label, external }: ContactItemProps) {
  return (
    <li className={styles.contactItem}>
      <Icon name={icon} size={14} className={styles.contactIcon} />
      <a href={href} target={external ? '_blank' : undefined} rel={external ? 'noopener noreferrer' : undefined}>
        {label}
      </a>
    </li>
  );
}

export default function CurriculoPage() {
  const { locale } = useLocale();
  const ui = STRINGS[locale].cv;
  useSeo({ title: ui.seoTitle, path: '/curriculo' });

  const data = useMemo(() => buildMasterCv(), []);
  const photoSrc = getAbout()?.avatar;
  const [params, setParams] = useSearchParams();
  const code = params.get('v');
  const isDefault = code === 'padrao';

  // receita decodificada do link; guarda o código de origem para não piscar entre trocas
  const [decoded, setDecoded] = useState<{ code: string; spec: CvSpec | null } | null>(null);
  const [building, setBuilding] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!code || isDefault || decoded?.code === code) return;
    let alive = true;
    decodeSpec(code)
      .then((spec) => alive && setDecoded({ code, spec }))
      .catch(() => alive && setDecoded({ code, spec: null }));
    return () => { alive = false; };
  }, [code, isDefault, decoded]);

  const spec: CvSpec | null = isDefault
    ? (defaultSpecs[locale] as CvSpec)
    : code && decoded?.code === code
      ? decoded.spec
      : null;
  const loading = Boolean(code) && !isDefault && decoded?.code !== code;
  const invalid = Boolean(code) && !isDefault && !loading && !spec;

  const view = buildView(data, spec, locale);
  const lang = view.lang;
  const t = STRINGS[lang].cv; // títulos no idioma do currículo, não no da interface

  const update = async (next: CvSpec) => {
    const nextCode = await encodeSpec(next);
    setDecoded({ code: nextCode, spec: next });
    setParams({ v: nextCode }, { replace: true });
  };

  const editing = building && Boolean(spec) && !isDefault;

  const toggleBuild = () => {
    if (editing) {
      setBuilding(false);
      return;
    }
    // o painel edita uma cópia: parte da versão aberta ou do completo
    if (!spec || isDefault) void update(spec ?? fullSpec(data, locale));
    setBuilding(true);
  };

  const showFull = () => {
    setBuilding(false);
    setParams({}, { replace: true });
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt(ui.copyLink, window.location.href);
    }
  };

  const fileName = `Gian-Pedro-Rodrigues-Curriculo-${lang.toUpperCase()}`;
  const printCv = () => {
    // o nome sugerido pelo "Salvar como PDF" vem do título da aba
    const title = document.title;
    document.title = fileName;
    window.print();
    document.title = title;
  };

  const downloadLabel = (
    <>
      <Icon name="download" size={16} />
      {ui.downloadPdf}
    </>
  );

  return (
    <div className={`container ${styles.page}`}>
      <div className={`${styles.toolbar} ${editing ? styles.wide : ''} no-print`}>
        <Link to="/" className={styles.backLink}>{ui.backToPortfolio}</Link>
        <div className={styles.actions}>
          {code && <button type="button" className={styles.toolBtn} onClick={showFull}>{ui.fullVersion}</button>}
          <button type="button" className={styles.toolBtn} aria-pressed={editing} onClick={toggleBuild}>
            {editing ? ui.closeBuild : ui.build}
          </button>
          {code && (
            <button type="button" className={styles.toolBtn} onClick={copyLink}>
              {copied ? ui.linkCopied : ui.copyLink}
            </button>
          )}
          {spec && !isDefault ? (
            <button type="button" className={styles.printBtn} onClick={printCv}>{downloadLabel}</button>
          ) : (
            // sem montagem, baixa o PDF de 1 página já publicado
            <a href={`/cv-${locale}.pdf`} download={`${fileName}.pdf`} className={styles.printBtn}>{downloadLabel}</a>
          )}
        </div>
      </div>

      {spec && !isDefault && spec.vaga && (
        <p className={`${styles.notice} ${editing ? styles.wide : ''} no-print`}>{ui.tailored}: <strong>{spec.vaga}</strong></p>
      )}
      {invalid && <p className={`${styles.notice} no-print`}>{ui.invalidLink}</p>}

      <div className={editing ? styles.layout : undefined}>
        {/* data-ready: o gerador de PDF espera a receita aplicada */}
        <article className={styles.sheet} data-ready={loading ? undefined : 'true'} lang={lang}>
          <header className={styles.header}>
            <div className={styles.headRow}>
              <div className={styles.headText}>
                <h1 className={styles.name}>{view.person.name}</h1>
                <p className={styles.tagline}>{view.headline}</p>
                <ul className={styles.contacts}>
                  <ContactItem icon="mail" href={`mailto:${view.person.email}`} label={view.person.email} />
                  <ContactItem icon="phone" href={`tel:${view.person.phone.replace(/[^\d+]/g, '')}`} label={view.person.phone} />
                  <ContactItem icon="link" href={view.person.url} label={hostOf(view.person.url)} external />
                  <ContactItem icon="linkedin" href={view.person.linkedin} label="linkedin.com/in/gian-pedro-rodrigues" external />
                  <ContactItem icon="github" href={view.person.github} label="github.com/GianSE" external />
                </ul>
              </div>
              {/* depois do texto no HTML: leitores automáticos pegam o nome primeiro */}
              {view.photo && photoSrc && <img src={photoSrc} alt="" className={styles.photo} />}
            </div>
          </header>

          {view.summary && (
            <section className={styles.section}>
              <h2>{t.summary}</h2>
              <p className={styles.text}>{view.summary}</p>
            </section>
          )}

          {view.objective && (
            <section className={styles.section}>
              <h2>{t.objective}</h2>
              <p className={styles.text}>{view.objective}</p>
            </section>
          )}

          {view.work.length > 0 && (
            <section className={styles.section}>
              <h2>{t.experience}</h2>
              {view.work.map((e) => <Entry key={e.id} entry={e} lang={lang} />)}
            </section>
          )}

          {view.education.length > 0 && (
            <section className={styles.section}>
              <h2>{t.education}</h2>
              {view.education.map((e) => <Entry key={e.id} entry={e} lang={lang} />)}
            </section>
          )}

          {view.projects.length > 0 && (
            <section className={styles.section}>
              <h2>{t.projects}</h2>
              <ul className={styles.plainList}>
                {view.projects.map((p) => (
                  <li key={p.id}>
                    <strong>{p.title}:</strong> {p.summary}
                    {p.url && <> <a href={p.url} target="_blank" rel="noopener noreferrer" className={styles.inlineLink}>{hostOf(p.url)}</a></>}
                    {p.bullets.length > 0 && (
                      <ul className={styles.entryHighlights}>
                        {p.bullets.map((b) => <li key={b.id}>{b.text}</li>)}
                      </ul>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {view.skills.length > 0 && (
            <section className={styles.section}>
              <h2>{t.skills}</h2>
              <ul className={styles.plainList}>
                {view.skills.map((s) => (
                  <li key={s.name}><strong>{s.name}:</strong> {s.items.join(', ')}</li>
                ))}
              </ul>
            </section>
          )}

          {view.languages.length > 0 && (
            <section className={styles.section}>
              <h2>{t.languages}</h2>
              {view.languages.every((l) => l.level.length < 40) ? (
                // níveis curtos (versões montadas): uma linha só
                <p className={styles.text}>{view.languages.map((l) => `${l.name}: ${l.level}`).join(' | ')}</p>
              ) : (
                <ul className={styles.plainList}>
                  {view.languages.map((l) => (
                    <li key={l.name}><strong>{l.name}:</strong> {l.level}</li>
                  ))}
                </ul>
              )}
            </section>
          )}
        </article>

        {editing && spec && (
          <CvBuilder data={data} spec={spec} uiLang={locale} pageFill={estimatePageFill(view)} onChange={update} />
        )}
      </div>
    </div>
  );
}
