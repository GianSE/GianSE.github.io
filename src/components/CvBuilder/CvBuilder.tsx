import type { ReactNode } from 'react';
import type { CvData, CvEntry, CvSpec, L10n, Lang, SpecEntry } from '@/cv/types';
import { findSkill, fullSpec, relang } from '@/cv/spec';
import defaultSpecs from '../../../content/cv/padrao.json';
import { STRINGS } from '@/i18n/strings';
import styles from './CvBuilder.module.css';

/**
 * Painel do modo "montar" do /curriculo: marca e desmarca o que entra.
 * Mexe só na receita (CvSpec); a página desenha o resultado e guarda o link.
 */

interface Props {
  data: CvData;
  spec: CvSpec;
  /** idioma da interface do site */
  uiLang: Lang;
  pageFill: number;
  onChange: (spec: CvSpec) => void;
}

type Section = 'experience' | 'education';

const pick = (x: L10n, lang: Lang) => x[lang] || x.pt;

/** Insere mantendo a ordem do mestre em relação aos itens que já estão na lista. */
function insertOrdered<T>(list: T[], item: T, key: (x: T) => string, order: string[]): T[] {
  const idx = order.indexOf(key(item));
  const pos = list.findIndex((x) => order.indexOf(key(x)) > idx);
  return pos === -1 ? [...list, item] : [...list.slice(0, pos), item, ...list.slice(pos)];
}

const bulletId = (b: string | { id: string }) => (typeof b === 'string' ? b : b.id);

interface CheckProps { checked: boolean; onToggle: () => void; children: ReactNode; strong?: boolean }

function Check({ checked, onToggle, children, strong }: CheckProps) {
  return (
    <label className={`${styles.check} ${strong ? styles.strong : ''}`}>
      <input type="checkbox" checked={checked} onChange={onToggle} />
      <span>{children}</span>
    </label>
  );
}

export function CvBuilder({ data, spec, uiLang, pageFill, onChange }: Props) {
  const t = STRINGS[uiLang].cv;
  const lang = spec.lang ?? uiLang;
  const set = (patch: Partial<CvSpec>) => onChange({ ...spec, ...patch });

  /* ---------- experiência / formação ---------- */
  const kindOf = (s: Section): CvEntry['kind'] => (s === 'experience' ? 'work' : 'education');
  const entriesOf = (s: Section) => data.entries.filter((e) => e.kind === kindOf(s));
  const specEntry = (s: Section, id: string) => spec[s]?.find((x) => x.id === id);

  const toggleEntry = (s: Section, e: CvEntry) => {
    const list = spec[s] ?? [];
    const next = specEntry(s, e.id)
      ? list.filter((x) => x.id !== e.id)
      : insertOrdered<SpecEntry>(
          list,
          { id: e.id, description: true, bullets: e.bullets.map((b) => b.id) },
          (x) => x.id,
          entriesOf(s).map((x) => x.id),
        );
    set({ [s]: next });
  };

  const updateEntry = (s: Section, id: string, fn: (x: SpecEntry) => SpecEntry) =>
    set({ [s]: (spec[s] ?? []).map((x) => (x.id === id ? fn(x) : x)) });

  const toggleBullet = (s: Section, e: CvEntry, id: string) =>
    updateEntry(s, e.id, (x) => {
      const current = x.bullets ?? e.bullets.map((b) => b.id);
      const has = current.some((b) => bulletId(b) === id);
      return {
        ...x,
        bullets: has
          ? current.filter((b) => bulletId(b) !== id)
          : insertOrdered(current, id, bulletId, e.bullets.map((b) => b.id)),
      };
    });

  /* ---------- projetos ---------- */
  const toggleProject = (id: string) => {
    const list = spec.projects ?? [];
    set({
      projects: list.some((p) => p.id === id)
        ? list.filter((p) => p.id !== id)
        : insertOrdered(list, { id }, (x) => x.id, data.projects.map((p) => p.id)),
    });
  };

  /* ---------- competências ---------- */
  const skillLines = spec.skills ?? [];
  const hasSkill = (item: L10n) => skillLines.some((l) => l.items.some((i) => findSkill(data, i) === item));

  const toggleSkill = (catIndex: number, item: L10n) => {
    if (hasSkill(item)) {
      set({
        skills: skillLines
          .map((l) => ({ ...l, items: l.items.filter((i) => findSkill(data, i) !== item) }))
          .filter((l) => l.items.length > 0),
      });
      return;
    }
    const cat = data.skills[catIndex];
    const catName = pick(cat.name, lang);
    const order = cat.items.map((i) => pick(i, lang));
    const existing = skillLines.find((l) => l.name === catName);
    if (existing) {
      set({
        skills: skillLines.map((l) =>
          l === existing ? { ...l, items: insertOrdered(l.items, pick(item, lang), (x) => x, order) } : l,
        ),
      });
    } else {
      const catOrder = data.skills.map((c) => pick(c.name, lang));
      set({ skills: insertOrdered(skillLines, { name: catName, items: [pick(item, lang)] }, (l) => l.name, catOrder) });
    }
  };

  /* ---------- textos ---------- */
  const hasSummary = spec.summary !== '';
  const hasObjective = Boolean(spec.objective);
  const hasLanguages = spec.languages !== false;

  const fill = Math.round(pageFill * 100);
  const over = pageFill > 1;

  const entryGroup = (s: Section, title: string) => (
    <details className={styles.group} open>
      <summary>{title}</summary>
      {entriesOf(s).map((e) => {
        const se = specEntry(s, e.id);
        const chosen = new Set((se?.bullets ?? e.bullets.map((b) => b.id)).map(bulletId));
        return (
          <div key={e.id} className={styles.entry}>
            <Check strong checked={Boolean(se)} onToggle={() => toggleEntry(s, e)}>
              {pick(e.role, lang)} <span className={styles.muted}>| {e.organization}</span>
            </Check>
            {se && (
              <div className={styles.nested}>
                {pick(e.description, lang) && (
                  <Check checked={Boolean(se.description)} onToggle={() => updateEntry(s, e.id, (x) => ({ ...x, description: !x.description }))}>
                    <em>{t.editorDescription}</em>
                  </Check>
                )}
                {e.bullets.map((b) => (
                  <Check key={b.id} checked={chosen.has(b.id)} onToggle={() => toggleBullet(s, e, b.id)}>
                    {pick(b.text, lang)}
                  </Check>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </details>
  );

  return (
    <aside className={`${styles.panel} no-print`} aria-label={t.editorTitle}>
      <div className={styles.head}>
        <strong>{t.editorTitle}</strong>
        <p>{t.editorHint}</p>
      </div>

      <div className={styles.row}>
        <span>{t.editorLanguage}</span>
        <div className={styles.seg}>
          {(['pt', 'en'] as const).map((l) => (
            <button key={l} type="button" aria-pressed={lang === l} onClick={() => l !== lang && onChange(relang(data, spec, l, defaultSpecs as Record<Lang, CvSpec>))}>
              {l.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      <p className={`${styles.fill} ${over ? styles.over : ''}`}>
        <span className={styles.bar}><span style={{ width: `${Math.min(fill, 100)}%` }} /></span>
        {(over ? t.pageOver : t.pageFill).replace('{n}', String(fill))}
      </p>

      <details className={styles.group} open>
        <summary>{t.editorTexts}</summary>
        <Check checked={hasSummary} onToggle={() => {
          const { summary: _drop, ...rest } = spec;
          onChange(hasSummary ? { ...spec, summary: '' } : rest);
        }}>{t.summary}</Check>
        {pick(data.objective, lang) && (
          <Check checked={hasObjective} onToggle={() => set({ objective: hasObjective ? undefined : pick(data.objective, lang) })}>
            {t.objective}
          </Check>
        )}
        <Check checked={hasLanguages} onToggle={() => set({ languages: !hasLanguages })}>{t.languages}</Check>
        <Check checked={Boolean(spec.photo)} onToggle={() => set({ photo: spec.photo ? undefined : true })}>{t.photo}</Check>
      </details>

      {entryGroup('experience', t.experience)}
      {entryGroup('education', t.education)}

      <details className={styles.group} open>
        <summary>{t.projects}</summary>
        {data.projects.map((p) => (
          <Check key={p.id} checked={Boolean(spec.projects?.some((x) => x.id === p.id))} onToggle={() => toggleProject(p.id)}>
            {pick(p.title, lang)}
          </Check>
        ))}
      </details>

      <details className={styles.group} open>
        <summary>{t.skills}</summary>
        {data.skills.map((c, ci) => (
          <div key={c.name.pt} className={styles.skillCat}>
            <span className={styles.muted}>{pick(c.name, lang)}</span>
            <div className={styles.chips}>
              {c.items.map((i) => (
                <button
                  key={i.pt}
                  type="button"
                  className={styles.chip}
                  aria-pressed={hasSkill(i)}
                  onClick={() => toggleSkill(ci, i)}
                >
                  {pick(i, lang)}
                </button>
              ))}
            </div>
          </div>
        ))}
      </details>

      <button type="button" className={styles.reset} onClick={() => onChange(fullSpec(data, lang))}>
        {t.reset}
      </button>
    </aside>
  );
}
