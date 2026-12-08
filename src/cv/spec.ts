import type {
  CvData,
  CvEntry,
  CvSpec,
  CvView,
  L10n,
  Lang,
  SpecBullet,
  SpecEntry,
  ViewEntry,
} from './types';

/**
 * Montagem do currículo: aplica uma receita (CvSpec) sobre o mestre (CvData).
 * Código puro, sem dependência do navegador nem de '@/': roda no site e no
 * Worker do MCP.
 */

const pick = (x: L10n, lang: Lang) => x[lang] || x.pt;

/** Limites de tamanho dos textos reescritos (evita colar a vaga inteira num bullet). */
export const LIMITS = { headline: 80, summary: 800, objective: 400, bullet: 260, vaga: 120 } as const;

/* ------------------------------ Visões ------------------------------ */

function entryView(e: CvEntry, lang: Lang, spec?: SpecEntry): ViewEntry {
  const bullets = spec?.bullets
    ? spec.bullets.flatMap((b) => {
        const id = typeof b === 'string' ? b : b.id;
        const src = e.bullets.find((x) => x.id === id);
        if (!src) return [];
        return [{ id, text: typeof b === 'string' ? pick(src.text, lang) : b.text }];
      })
    : e.bullets.map((b) => ({ id: b.id, text: pick(b.text, lang) }));
  return {
    id: e.id,
    role: pick(e.role, lang),
    organization: e.organization,
    start: e.start,
    end: e.end,
    current: e.current,
    description: !spec || spec.description ? pick(e.description, lang) || undefined : undefined,
    bullets,
  };
}

/** O mestre inteiro, sem receita: tudo o que já foi feito. */
export function masterView(data: CvData, lang: Lang): CvView {
  return {
    lang,
    person: data.person,
    headline: pick(data.person.headline, lang),
    summary: pick(data.summary, lang) || undefined,
    objective: pick(data.objective, lang) || undefined,
    work: data.entries.filter((e) => e.kind === 'work').map((e) => entryView(e, lang)),
    education: data.entries.filter((e) => e.kind === 'education').map((e) => entryView(e, lang)),
    projects: data.projects.map((p) => ({
      id: p.id,
      title: pick(p.title, lang),
      summary: pick(p.summary, lang),
      technologies: p.technologies,
      url: p.url,
      bullets: [],
    })),
    skills: data.skills.map((c) => ({ name: pick(c.name, lang), items: c.items.map((i) => pick(i, lang)) })),
    languages: data.languages.map((l) => ({ name: pick(l.name, lang), level: pick(l.level, lang) })),
  };
}

/** Normaliza para comparar nomes de competências (sem acento, sem caixa). */
const norm = (s: string) =>
  s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().replace(/\s+/g, ' ').trim();

/** Acha a competência do mestre; aceita o nome sem o parêntese ("PostgreSQL" para "PostgreSQL (serving BI)"). */
export function findSkill(data: CvData, name: string): L10n | undefined {
  const n = norm(name);
  const all = data.skills.flatMap((c) => c.items);
  return (
    all.find((i) => norm(i.pt) === n || norm(i.en) === n) ??
    all.find((i) => norm(i.pt.replace(/\s*\(.*\)$/, '')) === n || norm(i.en.replace(/\s*\(.*\)$/, '')) === n)
  );
}

/** Versão montada: só o que a receita pede, no idioma dela. */
export function buildView(data: CvData, spec: CvSpec | null, fallbackLang: Lang): CvView {
  if (!spec) return masterView(data, fallbackLang);
  const lang = spec.lang ?? fallbackLang;
  const entries = (list: SpecEntry[] | undefined, kind: CvEntry['kind']) =>
    (list ?? []).flatMap((s) => {
      const e = data.entries.find((x) => x.id === s.id && x.kind === kind);
      return e ? [entryView(e, lang, s)] : [];
    });

  return {
    lang,
    photo: spec.photo === true,
    person: data.person,
    headline: spec.headline || pick(data.person.headline, lang),
    summary: spec.summary ?? (pick(data.summary, lang) || undefined),
    objective: spec.objective || undefined,
    work: entries(spec.experience, 'work'),
    education: entries(spec.education, 'education'),
    projects: (spec.projects ?? []).flatMap((s) => {
      const p = data.projects.find((x) => x.id === s.id);
      if (!p) return [];
      // projetos: sem "bullets" na receita = sem bullets (só o resumo)
      const bullets = (s.bullets ?? []).flatMap((b) => {
        const id = typeof b === 'string' ? b : b.id;
        const src = p.bullets.find((x) => x.id === id);
        return src ? [{ id, text: typeof b === 'string' ? pick(src.text, lang) : b.text }] : [];
      });
      return [{ id: p.id, title: pick(p.title, lang), summary: pick(p.summary, lang), technologies: p.technologies, url: p.url, bullets }];
    }),
    skills: (spec.skills ?? []).map((line) => ({
      name: line.name,
      items: line.items.flatMap((i) => {
        const found = findSkill(data, i);
        if (!found) return [];
        // mantém o nome curto que a receita usou (ex.: "PostgreSQL"), traduzindo quando for o nome do mestre
        return [norm(i) === norm(found.pt) || norm(i) === norm(found.en) ? pick(found, lang) : i];
      }),
    })).filter((l) => l.items.length > 0),
    languages:
      spec.languages === false
        ? []
        // versão montada usa só o nível ("Intermediário (B1)"); o detalhe fica no completo
        : data.languages.map((l) => ({ name: pick(l.name, lang), level: pick(l.level, lang).split(':')[0] })),
  };
}

/** Receita com tudo marcado: ponto de partida do modo "montar" no site. */
export function fullSpec(data: CvData, lang: Lang): CvSpec {
  const entry = (e: CvEntry): SpecEntry => ({ id: e.id, description: true, bullets: e.bullets.map((b) => b.id) });
  return {
    v: 1,
    lang,
    objective: pick(data.objective, lang) || undefined,
    experience: data.entries.filter((e) => e.kind === 'work').map(entry),
    education: data.entries.filter((e) => e.kind === 'education').map(entry),
    projects: data.projects.map((p) => ({ id: p.id })),
    skills: data.skills.map((c) => ({ name: pick(c.name, lang), items: c.items.map((i) => pick(i, lang)) })),
    languages: true,
  };
}

/**
 * Troca o idioma de uma receita. Traduz o que veio do mestre ou da versão
 * padrão; texto reescrito à mão para a vaga fica como está.
 */
export function relang(data: CvData, spec: CvSpec, to: Lang, defaults: Record<Lang, CvSpec>): CvSpec {
  const from: Lang = to === 'en' ? 'pt' : 'en';
  const pairs = new Map<string, string>();
  const add = (a?: string, b?: string) => a && b && pairs.set(a, b);

  add(data.summary[from], data.summary[to]);
  add(data.objective[from], data.objective[to]);
  for (const c of data.skills) {
    add(c.name[from], c.name[to]);
    c.items.forEach((i) => add(i[from], i[to]));
  }
  const a = defaults[from];
  const b = defaults[to];
  add(a.summary, b.summary);
  add(a.vaga, b.vaga);
  a.skills?.forEach((line, i) => {
    add(line.name, b.skills?.[i]?.name);
    line.items.forEach((item, j) => add(item, b.skills?.[i]?.items[j]));
  });
  const bulletsOf = (s: CvSpec) =>
    [...(s.experience ?? []), ...(s.education ?? []), ...(s.projects ?? [])].flatMap((e) => e.bullets ?? []);
  const target = new Map(bulletsOf(b).flatMap((x) => (typeof x === 'string' ? [] : [[x.id, x.text] as const])));
  for (const x of bulletsOf(a)) {
    if (typeof x !== 'string') add(x.text, target.get(x.id));
  }

  const tr = (text: string) => pairs.get(text) ?? text;
  const entries = (list?: SpecEntry[]) =>
    list?.map((e) => ({
      ...e,
      bullets: e.bullets?.map((x) => (typeof x === 'string' ? x : { ...x, text: tr(x.text) })),
    }));

  return {
    ...spec,
    lang: to,
    vaga: spec.vaga && tr(spec.vaga),
    headline: spec.headline && tr(spec.headline),
    summary: spec.summary && tr(spec.summary),
    objective: spec.objective && tr(spec.objective),
    experience: entries(spec.experience),
    education: entries(spec.education),
    projects: entries(spec.projects),
    skills: spec.skills?.map((l) => ({ name: tr(l.name), items: l.items.map(tr) })),
  };
}

/* ----------------------------- Validação ----------------------------- */

export interface SpecCheck {
  errors: string[];
  warnings: string[];
  /** quanto da página A4 o conteúdo ocupa (1 = página cheia), estimativa */
  pageFill: number;
}

/**
 * Regra de ouro: a montagem escolhe e reescreve, nunca inventa. Todo bullet
 * aponta para um bullet real do mestre e toda competência existe no mestre.
 */
export function validateSpec(data: CvData, spec: CvSpec): SpecCheck {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (spec.v !== 1) errors.push('Campo "v" precisa ser 1.');
  if (spec.lang && spec.lang !== 'pt' && spec.lang !== 'en') errors.push('"lang" precisa ser "pt" ou "en".');

  const tooLong = (label: string, text: string | undefined, max: number) => {
    if (text && text.length > max) errors.push(`${label} tem ${text.length} caracteres (máximo ${max}).`);
  };
  tooLong('"headline"', spec.headline, LIMITS.headline);
  tooLong('"summary"', spec.summary, LIMITS.summary);
  tooLong('"objective"', spec.objective, LIMITS.objective);
  tooLong('"vaga"', spec.vaga, LIMITS.vaga);

  const checkBullets = (owner: string, list: SpecBullet[] | undefined, valid: Set<string>) => {
    const seen = new Set<string>();
    for (const b of list ?? []) {
      const id = typeof b === 'string' ? b : b?.id;
      if (!id || !valid.has(id)) {
        errors.push(`Bullet "${id}" não existe em "${owner}". Válidos: ${[...valid].join(', ') || '(nenhum)'}.`);
        continue;
      }
      if (seen.has(id)) warnings.push(`Bullet "${id}" aparece duas vezes.`);
      seen.add(id);
      if (typeof b !== 'string') {
        if (!b.text?.trim()) errors.push(`Bullet "${id}" está com o texto vazio.`);
        tooLong(`Bullet "${id}"`, b.text, LIMITS.bullet);
      }
    }
  };

  const checkEntries = (section: 'experience' | 'education', kind: CvEntry['kind']) => {
    const seen = new Set<string>();
    for (const s of spec[section] ?? []) {
      const e = data.entries.find((x) => x.id === s?.id);
      if (!e) {
        const ids = data.entries.filter((x) => x.kind === kind).map((x) => x.id);
        errors.push(`"${section}": "${s?.id}" não existe. Válidos: ${ids.join(', ')}.`);
        continue;
      }
      if (e.kind !== kind) {
        errors.push(`"${s.id}" é ${e.kind === 'work' ? 'experiência' : 'formação'}: vai em "${e.kind === 'work' ? 'experience' : 'education'}".`);
        continue;
      }
      if (seen.has(s.id)) warnings.push(`"${s.id}" aparece duas vezes.`);
      seen.add(s.id);
      checkBullets(s.id, s.bullets, new Set(e.bullets.map((b) => b.id)));
    }
  };
  checkEntries('experience', 'work');
  checkEntries('education', 'education');

  for (const s of spec.projects ?? []) {
    const p = data.projects.find((x) => x.id === s?.id);
    if (!p) {
      errors.push(`"projects": "${s?.id}" não existe. Válidos: ${data.projects.map((x) => x.id).join(', ')}.`);
      continue;
    }
    checkBullets(p.id, s.bullets, new Set(p.bullets.map((b) => b.id)));
  }

  for (const line of spec.skills ?? []) {
    if (!line?.name?.trim()) errors.push('Toda linha de "skills" precisa de "name".');
    for (const item of line?.items ?? []) {
      if (!findSkill(data, item)) errors.push(`Competência "${item}" não está no mestre.`);
    }
  }

  const pageFill = errors.length ? 0 : estimatePageFill(buildView(data, spec, spec.lang ?? 'pt'));
  if (pageFill > 1) {
    warnings.push(`Estimativa: ${Math.round(pageFill * 100)}% de uma página. Corte bullets ou encurte textos para caber em 1 página.`);
  }
  if (!spec.experience?.length) warnings.push('Nenhuma experiência profissional selecionada.');

  return { errors, warnings, pageFill };
}

/* ------------------------- Estimativa de página ------------------------- */

/**
 * Estimativa grosseira de altura no PDF A4 (em linhas de texto), calibrada
 * no layout de impressão do /curriculo. Serve só para avisar "não cabe".
 */
const PAGE_LINES = 62;
const lines = (text: string | undefined, perLine: number) => (text ? Math.ceil(text.length / perLine) : 0);

export function estimatePageFill(view: CvView): number {
  let total = 7.5; // cabeçalho: nome, cargo, contatos
  if (view.photo) total += 1; // a foto aumenta o cabeçalho
  const section = () => (total += 2.4);

  if (view.summary) { section(); total += lines(view.summary, 108); }
  if (view.objective) { section(); total += lines(view.objective, 108); }

  const entries = (list: ViewEntry[]) => {
    if (!list.length) return;
    section();
    for (const e of list) {
      total += lines(`${e.role} | ${e.organization}`, 72) * 1.2 + 0.9;
      total += lines(e.description, 100);
      for (const b of e.bullets) total += lines(b.text, 96) + 0.25;
    }
  };
  entries(view.work);
  entries(view.education);

  if (view.projects.length) {
    section();
    for (const p of view.projects) {
      total += lines(`${p.title}: ${p.summary} ${p.url ?? ''}`, 105) + 0.6;
      for (const b of p.bullets) total += lines(b.text, 96) + 0.25;
    }
  }
  if (view.skills.length) {
    section();
    for (const s of view.skills) total += lines(`${s.name}: ${s.items.join(', ')}`, 110) + 0.55;
  }
  if (view.languages.length) {
    section();
    total += lines(view.languages.map((l) => `${l.name}: ${l.level}`).join(' | '), 108);
  }
  return total / PAGE_LINES;
}

/* ------------------------------ Link ------------------------------ */
// Receita -> JSON -> deflate -> base64url. Cabe com folga numa URL.

function toBase64Url(bytes: Uint8Array): string {
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(s: string): Uint8Array {
  const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

async function pipe(bytes: Uint8Array, stream: CompressionStream | DecompressionStream): Promise<Uint8Array> {
  const out = new Blob([bytes as BufferSource]).stream().pipeThrough(stream);
  return new Uint8Array(await new Response(out).arrayBuffer());
}

export async function encodeSpec(spec: CvSpec): Promise<string> {
  const json = new TextEncoder().encode(JSON.stringify(spec));
  return toBase64Url(await pipe(json, new CompressionStream('deflate-raw')));
}

export async function decodeSpec(code: string): Promise<CvSpec> {
  const bytes = await pipe(fromBase64Url(code), new DecompressionStream('deflate-raw'));
  const spec = JSON.parse(new TextDecoder().decode(bytes)) as CvSpec;
  if (!spec || spec.v !== 1) throw new Error('Receita de currículo inválida.');
  return spec;
}
