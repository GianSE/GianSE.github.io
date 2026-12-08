/**
 * GianOS: comandos do terminal interativo.
 *
 * Cada comando devolve uma lista de passos (linhas, pausas e ações) que o
 * Terminal executa em ordem. Os textos vêm do conteúdo do site (content/),
 * então editar um .md também atualiza o que o terminal mostra.
 */
import type { Locale } from '@/types/locale';
import type { Theme } from '@/types/theme';
import type { Experience } from '@/types/content';
import { SITE } from '@/data/site';
import {
  getAbout,
  getExperiences,
  getProjects,
  localizeAbout,
  localizeExperience,
  localizeProject,
} from '@/services/content.service';
import { scrollToSection, writeMessage } from '@/utils/scroll';

export type Tone = 'out' | 'muted' | 'accent' | 'bright' | 'ok' | 'warn' | 'error';

export interface Part {
  text: string;
  tone?: Tone;
}

export interface Line {
  text?: string;
  tone?: Tone;
  /** trechos com cores diferentes na mesma linha (substitui text) */
  parts?: Part[];
  /** link: começa com "/" = rota do site; senão abre em nova aba */
  href?: string;
  /** troca a última linha em vez de criar outra (barras de progresso) */
  replace?: boolean;
  /** mantém espaços e não quebra a linha (arte ASCII) */
  pre?: boolean;
}

export type Step = Line | { wait: number } | { run: () => void };

export interface Ctx {
  locale: Locale;
  theme: Theme;
  args: string[];
  history: string[];
  /** tela estreita: arte e tabelas mudam de formato */
  narrow: boolean;
  navigate: (to: string) => void;
  setTheme: (theme: Theme) => void;
  setLocale: (locale: Locale) => void;
  clear: () => void;
  matrix: () => void;
  snake: () => void;
}

interface Command {
  name: string;
  aliases?: string[];
  /** aparece no help; sem descrição = comando escondido */
  desc?: { pt: string; en: string };
  complete?: () => string[];
  run: (ctx: Ctx) => Step[];
}

/* ------------------------------ utilidades ------------------------------ */

const tr = (ctx: { locale: Locale }, pt: string, en: string) => (ctx.locale === 'pt' ? pt : en);
const blank: Line = { text: '' };
const pad = (s: string, n: number) => (s.length >= n ? `${s}  ` : s + ' '.repeat(n - s.length));
const orgShort = (org: string) => org.replace(/\s*\(.*\)\s*$/, '');

function period(e: Experience, locale: Locale): string {
  const fmt = (d: string) => {
    const [y, m] = d.split('-');
    return m ? `${m}/${y}` : y;
  };
  const end = e.current ? (locale === 'pt' ? 'atual' : 'present') : e.endDate ? fmt(e.endDate) : '';
  return `${fmt(e.startDate)} → ${end}`;
}

function monthsSince(yearMonth: string): number {
  const [y, m = 1] = yearMonth.split('-').map(Number);
  const now = new Date();
  return Math.max(0, (now.getFullYear() - y) * 12 + (now.getMonth() + 1 - m));
}

function bar(done: number, total = 10): string {
  return '█'.repeat(done) + '░'.repeat(total - done);
}

function progress(label: string, tone: Tone = 'accent', ms = 90): Step[] {
  const steps: Step[] = [{ text: `${label} [${bar(0)}]   0%`, tone }];
  for (let i = 1; i <= 10; i++) {
    steps.push({ wait: ms }, { text: `${label} [${bar(i)}] ${String(i * 10).padStart(3)}%`, tone, replace: true });
  }
  return steps;
}

/* ------------------------------- segredos ------------------------------- */

/** pontos no snake que liberam o segredo */
export const SNAKE_GOAL = 15;

const SECRETS: Record<string, { pt: string; en: string }> = {
  hire: { pt: 'O que um recrutador digitaria se tivesse superpoderes?', en: 'What would a recruiter type with superpowers?' },
  rm: { pt: 'Todo dev já teve vontade de apagar tudo.', en: 'Every dev has wanted to delete everything once.' },
  exit: { pt: 'Tente ir embora.', en: 'Try to leave.' },
  vim: { pt: 'Um editor famoso porque ninguém consegue sair dele.', en: 'An editor famous because nobody can quit it.' },
  ping: { pt: 'Veja se o site ainda está vivo.', en: 'Check if the site is still alive.' },
  hello: { pt: 'Seja educado e cumprimente.', en: 'Be polite and say hi.' },
  '42': { pt: 'A resposta para a vida, o universo e tudo mais.', en: 'The answer to life, the universe and everything.' },
  hack: { pt: 'Tente invadir o sistema.', en: 'Try to hack the system.' },
  snake: { pt: `Faça ${SNAKE_GOAL} pontos no snake.`, en: `Score ${SNAKE_GOAL} points in snake.` },
};
const SECRET_KEY = 'gianos-secrets';

function readFound(): string[] {
  try {
    const list = JSON.parse(localStorage.getItem(SECRET_KEY) ?? '[]');
    return Array.isArray(list) ? list.filter((id) => id in SECRETS) : [];
  } catch {
    return [];
  }
}

/** Marca o segredo e devolve a linha de comemoração (vazia se já tinha achado). */
function discover(ctx: { locale: Locale }, id: string): Step[] {
  const found = readFound();
  if (found.includes(id)) return [];
  found.push(id);
  try {
    localStorage.setItem(SECRET_KEY, JSON.stringify(found));
  } catch {
    /* sem storage: conta só nesta visita */
  }
  const total = Object.keys(SECRETS).length;
  return [
    blank,
    { text: `★ ${tr(ctx, 'Segredo encontrado', 'Secret found')} (${found.length}/${total})`, tone: 'warn' },
  ];
}

/* -------------------------------- dados -------------------------------- */

const about = (ctx: Ctx) => {
  const raw = getAbout();
  return raw ? localizeAbout(raw, ctx.locale) : undefined;
};
const experiences = (ctx: Ctx) => getExperiences().map((e) => localizeExperience(e, ctx.locale));
const isEducation = (e: Experience) => e.area === 'Formação' || e.area_en === 'Education';
const projects = (ctx: Ctx) => getProjects().map((p) => localizeProject(p, ctx.locale));
const slugs = () => getProjects().map((p) => p.slug);

const FILES = ['about.txt', 'skills.txt', 'contact.txt', 'career.sh', 'projects/'];

let coffees = 0;

/* ------------------------------- comandos ------------------------------- */

const COMMANDS: Command[] = [
  {
    name: 'help',
    aliases: ['man', 'ajuda', '?'],
    desc: { pt: 'Mostra esta lista', en: 'Show this list' },
    run: (ctx) => {
      const rows = COMMANDS.filter((c) => c.desc).map<Line>((c) => ({
        parts: [
          { text: `  ${pad(c.name, 14)}`, tone: 'accent' },
          { text: tr(ctx, c.desc!.pt, c.desc!.en), tone: 'out' },
        ],
      }));
      return [
        { text: tr(ctx, 'GianOS 1.0 · comandos disponíveis', 'GianOS 1.0 · available commands'), tone: 'bright' },
        blank,
        ...rows,
        blank,
        { text: tr(ctx, 'Existem comandos secretos escondidos. Boa caça. 👀', 'There are secret commands hidden here. Happy hunting. 👀'), tone: 'warn' },
        { text: tr(ctx, 'Tab completa · ↑ ↓ histórico · Ctrl+L limpa · Ctrl+C cancela', 'Tab completes · ↑ ↓ history · Ctrl+L clears · Ctrl+C cancels'), tone: 'muted' },
      ];
    },
  },
  {
    name: 'about',
    aliases: ['sobre'],
    desc: { pt: 'Quem é o Gian?', en: 'Who is Gian?' },
    run: (ctx) => {
      const a = about(ctx);
      if (!a) return [{ text: SITE.name, tone: 'bright' }];
      return [
        { text: `${SITE.name} · ${a.headline}`, tone: 'bright' },
        blank,
        ...a.paragraphs.flatMap<Step>((p, i) => (i ? [blank, { text: p }] : [{ text: p }])),
      ];
    },
  },
  {
    name: 'skills',
    aliases: ['stack'],
    desc: { pt: 'O que eu sei fazer', en: 'What I can do' },
    run: (ctx) => {
      const a = about(ctx);
      if (!a) return [];
      return a.skills.flatMap<Step>((cat, i) => [
        ...(i ? [blank] : []),
        { text: `▸ ${ctx.locale === 'en' ? cat.name_en || cat.name : cat.name}`, tone: 'accent' },
        { text: cat.items.map((s) => (ctx.locale === 'en' ? s.name_en || s.name : s.name)).join(' · ') },
      ]);
    },
  },
  {
    name: 'projects',
    aliases: ['projetos', 'open'],
    desc: { pt: 'Meus projetos (projects <nome> para detalhes)', en: 'My projects (projects <name> for details)' },
    complete: slugs,
    run: (ctx) => {
      const list = projects(ctx);
      const slug = ctx.args[0]?.replace(/\/$/, '').toLowerCase();
      if (slug) {
        const p = list.find((x) => x.slug === slug);
        if (!p) {
          return [
            { text: tr(ctx, `projects: "${slug}" não encontrado.`, `projects: "${slug}" not found.`), tone: 'error' },
            { text: tr(ctx, `Disponíveis: ${slugs().join(', ')}`, `Available: ${slugs().join(', ')}`), tone: 'muted' },
          ];
        }
        const links: Step[] = [];
        if (p.demo) links.push({ text: `↗ demo     ${p.demo}`, href: p.demo, tone: 'accent' });
        if (p.github) links.push({ text: `↗ github   ${p.github}`, href: p.github, tone: 'accent' });
        return [
          { text: p.title, tone: 'bright' },
          { text: `${p.category} · ${p.technologies.join(', ')}`, tone: 'muted' },
          blank,
          { text: p.summary || p.description },
          blank,
          ...links,
          { text: tr(ctx, `→ abrir a página do projeto`, `→ open project page`), href: `/projetos/${p.slug}`, tone: 'accent' },
        ];
      }
      const width = Math.max(...list.map((p) => p.slug.length)) + 2;
      return [
        ...list.map<Line>((p) =>
          ctx.narrow
            ? { parts: [{ text: p.slug, tone: 'accent' }, { text: `  ${p.category}`, tone: 'muted' }], href: `/projetos/${p.slug}` }
            : {
                parts: [
                  { text: pad(p.slug, width), tone: 'accent' },
                  { text: pad(p.category, 12), tone: 'muted' },
                  { text: p.summary || p.title, tone: 'out' },
                ],
                href: `/projetos/${p.slug}`,
                pre: true,
              },
        ),
        blank,
        { text: tr(ctx, 'Dica: projects mercadotech (ou clique num deles)', 'Tip: projects mercadotech (or click one)'), tone: 'muted' },
      ];
    },
  },
  {
    name: 'experience',
    aliases: ['experiencia', 'work'],
    desc: { pt: 'Experiência profissional', en: 'Work experience' },
    run: (ctx) =>
      experiences(ctx)
        .filter((e) => !isEducation(e))
        .sort((a, b) => b.startDate.localeCompare(a.startDate))
        .flatMap<Step>((e, i) => [
          ...(i ? [blank] : []),
          { parts: [{ text: `${e.role} · ${orgShort(e.organization)}`, tone: 'bright' }, { text: `  ${period(e, ctx.locale)}`, tone: 'muted' }] },
          ...(e.keyPoints ?? e.highlights.slice(0, 2)).map<Line>((k) => ({ text: `  ✔ ${k}` })),
        ]),
  },
  {
    name: 'education',
    aliases: ['formacao', 'educacao'],
    desc: { pt: 'Formação acadêmica', en: 'Education' },
    run: (ctx) =>
      experiences(ctx)
        .filter(isEducation)
        .sort((a, b) => b.startDate.localeCompare(a.startDate))
        .map<Line>((e) => ({
          parts: [{ text: `🎓 ${e.role} · ${orgShort(e.organization)}`, tone: 'bright' }, { text: `  ${period(e, ctx.locale)}`, tone: 'muted' }],
        })),
  },
  {
    name: './career.sh',
    aliases: ['career', 'career.sh', 'sh', 'bash'],
    desc: { pt: 'Executa minha trajetória', en: 'Run my career path' },
    run: (ctx) => {
      const list = experiences(ctx).sort((a, b) => a.startDate.localeCompare(b.startDate));
      const steps: Step[] = [
        { text: '#!/bin/bash', tone: 'muted' },
        { text: tr(ctx, 'Executando a trajetória de Gian Pedro Rodrigues...', 'Running the career of Gian Pedro Rodrigues...'), tone: 'out' },
        { wait: 500 },
      ];
      for (const e of list) {
        steps.push(
          blank,
          { parts: [{ text: '==> ', tone: 'accent' }, { text: `${e.role} · ${orgShort(e.organization)}`, tone: 'bright' }, { text: `  ${period(e, ctx.locale)}`, tone: 'muted' }] },
          { wait: 350 },
        );
        for (const k of e.keyPoints ?? []) steps.push({ text: `    ✔ ${k}`, tone: 'ok' }, { wait: 160 });
      }
      steps.push(
        blank,
        { text: tr(ctx, '✔ Build concluído. Próximo capítulo: em desenvolvimento...', '✔ Build succeeded. Next chapter: in progress...'), tone: 'ok' },
      );
      return steps;
    },
  },
  {
    name: 'neofetch',
    aliases: ['fastfetch', 'screenfetch'],
    desc: { pt: 'Ficha técnica do sistema', en: 'System info' },
    run: (ctx) => {
      const job = experiences(ctx).find((e) => e.current && !isEducation(e));
      const art = [
        '   ▄▄████▄▄   ',
        ' ▄██▀    ▀██▄ ',
        ' ██           ',
        ' ██     ▄▄▄▄▄ ',
        ' ██      ▀▀██ ',
        ' ▀██▄    ▄██▀ ',
        '   ▀▀████▀▀   ',
      ];
      const info: Part[][] = [
        [{ text: 'gian', tone: 'accent' }, { text: '@', tone: 'out' }, { text: 'gianos', tone: 'accent' }],
        [{ text: '-----------', tone: 'muted' }],
        [{ text: 'OS: ', tone: 'accent' }, { text: tr(ctx, 'GianOS 1.0 (Engenharia da Computação)', 'GianOS 1.0 (Computer Engineering)') }],
        ...(job ? [[{ text: 'Host: ', tone: 'accent' as Tone }, { text: `${job.role} @ ${orgShort(job.organization)}` }]] : []),
        ...(job ? [[{ text: 'Uptime: ', tone: 'accent' as Tone }, { text: tr(ctx, `${monthsSince(job.startDate)} meses em produção`, `${monthsSince(job.startDate)} months in production`) }]] : []),
        [{ text: 'Shell: ', tone: 'accent' }, { text: tr(ctx, 'bash (com muito TypeScript)', 'bash (with lots of TypeScript)') }],
        [{ text: 'Stack: ', tone: 'accent' }, { text: 'Python, React, Node.js, PostgreSQL' }],
        [{ text: tr(ctx, 'Foco: ', 'Focus: '), tone: 'accent' }, { text: tr(ctx, 'Dados · Software · IA', 'Data · Software · AI') }],
        [{ text: 'Status: ', tone: 'accent' }, { text: tr(ctx, 'construindo coisas', 'building things') }],
      ];
      const palette: Line = {
        parts: (['error', 'warn', 'ok', 'accent', 'bright', 'muted'] as Tone[]).map((tone) => ({ text: '███', tone })),
        pre: true,
      };
      if (ctx.narrow) {
        return [...art.map<Line>((l) => ({ text: l, tone: 'accent', pre: true })), blank, ...info.map<Line>((parts) => ({ parts })), blank, palette];
      }
      const rows = Math.max(art.length, info.length);
      const lines: Line[] = [];
      for (let i = 0; i < rows; i++) {
        lines.push({ parts: [{ text: `${art[i] ?? ' '.repeat(14)}   `, tone: 'accent' }, ...(info[i] ?? [])], pre: true });
      }
      lines.push({ parts: [{ text: ' '.repeat(17) }, ...palette.parts!], pre: true });
      return lines;
    },
  },
  {
    name: 'contact',
    aliases: ['contato', 'email'],
    desc: { pt: 'Fale comigo', en: 'Get in touch' },
    run: (ctx) => [
      { parts: [{ text: 'e-mail    ', tone: 'muted' }, { text: SITE.email, tone: 'accent' }], href: `mailto:${SITE.email}` },
      { parts: [{ text: 'linkedin  ', tone: 'muted' }, { text: 'in/gian-pedro-rodrigues', tone: 'accent' }], href: SITE.linkedinUrl },
      { parts: [{ text: 'github    ', tone: 'muted' }, { text: 'github.com/GianSE', tone: 'accent' }], href: SITE.githubUrl },
      blank,
      { text: tr(ctx, 'Levando você ao formulário...', 'Taking you to the form...'), tone: 'muted' },
      { wait: 700 },
      { run: () => scrollToSection('contact') },
    ],
  },
  {
    name: 'cv',
    aliases: ['curriculo', 'resume'],
    desc: { pt: 'Abre meu currículo', en: 'Open my resume' },
    run: (ctx) => [
      { text: tr(ctx, 'Abrindo o currículo...', 'Opening resume...'), tone: 'muted' },
      { wait: 400 },
      { run: () => ctx.navigate(SITE.cvUrl) },
    ],
  },
  {
    name: 'github',
    aliases: ['gh'],
    desc: { pt: 'Abre meu GitHub', en: 'Open my GitHub' },
    run: (ctx) => [
      { run: () => window.open(SITE.githubUrl, '_blank', 'noopener') },
      { text: tr(ctx, `Abrindo ${SITE.githubUrl}`, `Opening ${SITE.githubUrl}`), href: SITE.githubUrl, tone: 'accent' },
    ],
  },
  {
    name: 'linkedin',
    desc: { pt: 'Abre meu LinkedIn', en: 'Open my LinkedIn' },
    run: (ctx) => [
      { run: () => window.open(SITE.linkedinUrl, '_blank', 'noopener') },
      { text: tr(ctx, 'Abrindo o LinkedIn...', 'Opening LinkedIn...'), href: SITE.linkedinUrl, tone: 'accent' },
    ],
  },
  {
    name: 'coffee',
    aliases: ['cafe', 'café'],
    desc: { pt: 'Um cafezinho ☕', en: 'Grab a coffee ☕' },
    run: (ctx) => {
      coffees += 1;
      const extra: Step[] =
        coffees === 3
          ? [{ text: tr(ctx, 'Terceiro café. Talvez seja hora de um copo d’água. 💧', 'Third coffee. Maybe time for a glass of water. 💧'), tone: 'muted' }]
          : coffees > 3
            ? [{ text: tr(ctx, `${coffees} cafés. Agora você programa em Assembly.`, `${coffees} coffees. You now code in Assembly.`), tone: 'muted' }]
            : [];
      return [
        { text: tr(ctx, 'Preparando café...', 'Brewing coffee...'), tone: 'muted' },
        { wait: 300 },
        ...progress('☕', 'warn', 110),
        { wait: 200 },
        { text: tr(ctx, 'Café pronto! Bora construir algo incrível.', 'Coffee ready! Let’s build something awesome.'), tone: 'ok' },
        ...extra,
      ];
    },
  },
  {
    name: 'matrix',
    desc: { pt: 'Entra na Matrix (Esc para sair)', en: 'Enter the Matrix (Esc to quit)' },
    run: (ctx) => [
      { text: tr(ctx, 'Wake up, visitante...', 'Wake up, visitor...'), tone: 'ok' },
      { wait: 700 },
      { run: ctx.matrix },
    ],
  },
  {
    name: 'snake',
    aliases: ['cobrinha', 'game', 'jogo'],
    desc: { pt: 'Jogo da cobrinha 🐍', en: 'Snake game 🐍' },
    run: (ctx) => [
      { text: tr(ctx, 'Carregando snake.exe...', 'Loading snake.exe...'), tone: 'muted' },
      { wait: 300 },
      { run: ctx.snake },
    ],
  },
  {
    name: 'theme',
    aliases: ['tema'],
    desc: { pt: 'Troca o tema (theme dark | light)', en: 'Switch theme (theme dark | light)' },
    complete: () => ['dark', 'light'],
    run: (ctx) => {
      const arg = ctx.args[0];
      const next: Theme = arg === 'dark' || arg === 'light' ? arg : ctx.theme === 'dark' ? 'light' : 'dark';
      return [
        { run: () => ctx.setTheme(next) },
        { text: tr(ctx, `Tema: ${next === 'dark' ? 'escuro' : 'claro'}`, `Theme: ${next}`), tone: 'ok' },
      ];
    },
  },
  {
    name: 'lang',
    aliases: ['idioma'],
    desc: { pt: 'Troca o idioma (lang pt | en)', en: 'Switch language (lang pt | en)' },
    complete: () => ['pt', 'en'],
    run: (ctx) => {
      const arg = ctx.args[0];
      const next: Locale = arg === 'pt' || arg === 'en' ? arg : ctx.locale === 'pt' ? 'en' : 'pt';
      return [
        { run: () => ctx.setLocale(next) },
        { text: next === 'pt' ? 'Idioma: português' : 'Language: English', tone: 'ok' },
      ];
    },
  },
  {
    name: 'history',
    desc: { pt: 'Comandos que você já digitou', en: 'Commands you typed' },
    run: (ctx) =>
      ctx.history.length
        ? ctx.history.map<Line>((h, i) => ({ parts: [{ text: `${String(i + 1).padStart(4)}  `, tone: 'muted' }, { text: h }], pre: true }))
        : [{ text: tr(ctx, 'Nada por aqui ainda.', 'Nothing here yet.'), tone: 'muted' }],
  },
  {
    name: 'clear',
    aliases: ['cls'],
    desc: { pt: 'Limpa a tela', en: 'Clear the screen' },
    run: (ctx) => [{ run: ctx.clear }],
  },
  {
    name: 'easteregg',
    aliases: ['secrets', 'segredos'],
    desc: { pt: '???', en: '???' },
    run: (ctx) => {
      const found = readFound();
      const total = Object.keys(SECRETS).length;
      if (found.length === total) {
        return [
          { text: tr(ctx, `Você encontrou todos os ${total} segredos. Respeito. 🏆`, `You found all ${total} secrets. Respect. 🏆`), tone: 'warn' },
          { text: tr(ctx, `Me manda um oi contando isso: ${SITE.email}`, `Send me a hi about it: ${SITE.email}`), href: `mailto:${SITE.email}`, tone: 'accent' },
        ];
      }
      const missing = Object.keys(SECRETS).filter((id) => !found.includes(id));
      const hint = SECRETS[missing[Math.floor(Math.random() * missing.length)]];
      return [
        { text: tr(ctx, `Segredos encontrados: ${found.length} de ${total}`, `Secrets found: ${found.length} of ${total}`), tone: 'warn' },
        { parts: [{ text: tr(ctx, 'Dica: ', 'Hint: '), tone: 'accent' }, { text: tr(ctx, hint.pt, hint.en) }] },
      ];
    },
  },

  /* ---------- escondidos (fora do help, mas não contam como segredo) ---------- */
  {
    name: 'whoami',
    run: (ctx) => [
      { text: tr(ctx, 'visitante', 'visitor') },
      { text: tr(ctx, 'Curioso, pelo visto. Quer saber quem eu sou? Digite about.', 'Curious, it seems. Want to know who I am? Type about.'), tone: 'muted' },
    ],
  },
  { name: 'pwd', run: () => [{ text: '/home/gian/portfolio' }] },
  {
    name: 'ls',
    aliases: ['dir', 'll'],
    complete: () => ['-a', '-la', 'projects/'],
    run: (ctx) => {
      if (ctx.args.some((a) => a.startsWith('projects'))) return [{ text: slugs().join('  '), tone: 'accent' }];
      const all = ctx.args.some((a) => a.startsWith('-') && a.includes('a'));
      return [{ text: [...(all ? ['.', '..', '.secrets'] : []), ...FILES].join('  '), tone: 'accent', pre: !ctx.narrow }];
    },
  },
  {
    name: 'cat',
    aliases: ['less', 'more'],
    complete: () => [...FILES, '.secrets'],
    run: (ctx) => {
      const file = ctx.args[0];
      if (!file) return [{ text: tr(ctx, 'cat: qual arquivo? Tente ls.', 'cat: which file? Try ls.'), tone: 'error' }];
      const map: Record<string, string> = { 'about.txt': 'about', 'skills.txt': 'skills', 'contact.txt': 'contact' };
      if (map[file]) return find(map[file])!.run(ctx);
      if (file === 'career.sh') return [{ text: '#!/bin/bash', tone: 'muted' }, { text: tr(ctx, '# rode com: ./career.sh', '# run it with: ./career.sh'), tone: 'muted' }];
      if (file.startsWith('projects')) return [{ text: tr(ctx, `cat: ${file}: é um diretório`, `cat: ${file}: is a directory`), tone: 'error' }];
      if (file === '.secrets') {
        return [
          { text: tr(ctx, 'cat: .secrets: permissão negada', 'cat: .secrets: permission denied'), tone: 'error' },
          { text: tr(ctx, 'Segredos não se leem: se descobrem. Tente easteregg.', 'Secrets are not read, they are discovered. Try easteregg.'), tone: 'muted' },
        ];
      }
      return [{ text: tr(ctx, `cat: ${file}: arquivo não encontrado`, `cat: ${file}: no such file`), tone: 'error' }];
    },
  },
  {
    name: 'cd',
    run: (ctx) => [{ text: tr(ctx, 'cd: tudo o que importa já está neste diretório.', 'cd: everything that matters is already in this directory.'), tone: 'muted' }],
  },
  { name: 'uname', run: () => [{ text: 'GianOS 1.0.0 gianse.github.io React/18 TypeScript x86_64' }] },
  {
    name: 'date',
    aliases: ['data'],
    run: (ctx) => [{ text: new Date().toLocaleString(ctx.locale === 'pt' ? 'pt-BR' : 'en-US', { dateStyle: 'full', timeStyle: 'short' }) }],
  },
  { name: 'echo', run: (ctx) => [{ text: ctx.args.join(' ') }] },
  {
    name: 'sudo',
    complete: () => ['hire gian'],
    run: (ctx) => {
      const rest = ctx.args.join(' ').toLowerCase();
      if (/^(hire|contrata[r]?)\s+gian/.test(rest)) {
        const user = tr(ctx, 'recrutador', 'recruiter');
        const steps: Step[] = [{ text: `[sudo] password for ${user}: `, tone: 'out' }];
        for (let i = 1; i <= 8; i++) steps.push({ wait: 70 }, { text: `[sudo] password for ${user}: ${'*'.repeat(i)}`, replace: true });
        return [
          ...steps,
          { wait: 350 },
          { text: tr(ctx, 'Verificando credenciais...', 'Checking credentials...'), tone: 'muted' },
          { wait: 600 },
          { text: tr(ctx, 'Acesso liberado! 🚀', 'Access granted! 🚀'), tone: 'ok' },
          { text: tr(ctx, 'O Gian está pronto para novos desafios.', 'Gian is ready for new challenges.'), tone: 'bright' },
          ...discover(ctx, 'hire'),
          blank,
          { text: tr(ctx, 'Abrindo o contato...', 'Opening contact...'), tone: 'muted' },
          { wait: 900 },
          { run: writeMessage },
        ];
      }
      if (rest.startsWith('rm')) return find('rm')!.run(ctx);
      return [
        { text: tr(ctx, 'visitante não está no arquivo sudoers. Este incidente será reportado.', 'visitor is not in the sudoers file. This incident will be reported.'), tone: 'error' },
        { text: tr(ctx, '(dica: o único sudo que funciona aqui envolve contratar alguém)', '(hint: the only sudo that works here involves hiring someone)'), tone: 'muted' },
      ];
    },
  },

  /* ------------------------------ segredos ------------------------------ */
  {
    name: 'rm',
    run: (ctx) => [
      { text: tr(ctx, 'rm: removendo tudo...', 'rm: removing everything...'), tone: 'error' },
      { wait: 500 },
      ...progress('rm', 'error', 70),
      { wait: 300 },
      { text: tr(ctx, 'Brincadeira. Permissão negada. Este portfólio tem backup no Git. 😅', 'Just kidding. Permission denied. This portfolio is backed up in Git. 😅'), tone: 'ok' },
      ...discover(ctx, 'rm'),
    ],
  },
  {
    name: 'exit',
    aliases: ['quit', 'logout', 'sair'],
    run: (ctx) => [
      { text: tr(ctx, 'Não dá para sair: você está gostando demais. 😄', 'You can’t leave: you’re enjoying it too much. 😄'), tone: 'out' },
      ...discover(ctx, 'exit'),
    ],
  },
  {
    name: 'vim',
    aliases: ['vi', 'nvim', 'nano', 'emacs'],
    run: (ctx) => [
      { text: tr(ctx, 'Abrindo o editor...', 'Opening editor...'), tone: 'muted' },
      { wait: 600 },
      { text: tr(ctx, 'Pensando bem, melhor não. Ninguém nunca conseguiu sair dele.', 'On second thought, better not. Nobody has ever managed to quit it.'), tone: 'out' },
      { text: tr(ctx, '(dica para a vida: Esc, depois :q!)', '(life tip: Esc, then :q!)'), tone: 'muted' },
      ...discover(ctx, 'vim'),
    ],
  },
  {
    name: 'ping',
    complete: () => ['gianse.github.io'],
    run: (ctx) => {
      const host = ctx.args[0] || 'gianse.github.io';
      const steps: Step[] = [{ text: `PING ${host}: 56 data bytes`, tone: 'muted' }];
      for (let i = 1; i <= 3; i++) {
        steps.push({ wait: 450 }, { text: `64 bytes from ${host}: icmp_seq=${i} ttl=64 time=${(Math.random() * 0.8 + 0.2).toFixed(2)} ms` });
      }
      return [
        ...steps,
        { text: tr(ctx, '3 pacotes enviados, 3 recebidos, 0% de perda', '3 packets transmitted, 3 received, 0% packet loss'), tone: 'ok' },
        { text: tr(ctx, `O Gian também responde rápido: ${SITE.email}`, `Gian replies fast too: ${SITE.email}`), href: `mailto:${SITE.email}`, tone: 'accent' },
        ...discover(ctx, 'ping'),
      ];
    },
  },
  {
    name: 'hello',
    aliases: ['hi', 'oi', 'ola', 'olá', 'hey', 'eae', 'salve'],
    run: (ctx) => [
      { text: tr(ctx, 'Oi! 👋 Que bom ter você por aqui.', 'Hi! 👋 Glad you’re here.'), tone: 'bright' },
      { text: tr(ctx, 'Se quiser conversar de verdade, digite contact.', 'If you want to really talk, type contact.'), tone: 'muted' },
      ...discover(ctx, 'hello'),
    ],
  },
  {
    name: '42',
    run: (ctx) => [
      { text: tr(ctx, 'A resposta para a vida, o universo e tudo mais.', 'The answer to life, the universe and everything.'), tone: 'out' },
      { text: tr(ctx, 'Agora só falta descobrir a pergunta.', 'Now we just need to find the question.'), tone: 'muted' },
      ...discover(ctx, '42'),
    ],
  },
  {
    name: 'hack',
    aliases: ['hacker', 'hackear', 'invadir'],
    run: (ctx) => [
      { text: tr(ctx, 'Iniciando invasão ao mainframe...', 'Starting mainframe intrusion...'), tone: 'ok' },
      { wait: 400 },
      ...progress(tr(ctx, 'bypass', 'bypass'), 'ok', 80),
      { text: tr(ctx, 'Escalando privilégios...', 'Escalating privileges...'), tone: 'ok' },
      { wait: 800 },
      { text: tr(ctx, 'ACESSO NEGADO', 'ACCESS DENIED'), tone: 'error' },
      { text: tr(ctx, 'Este sistema usa RLS: cada pessoa só vê o que pode ver. 😉', 'This system uses RLS: everyone only sees what they’re allowed to. 😉'), tone: 'muted' },
      ...discover(ctx, 'hack'),
    ],
  },
];

/* ------------------------------ busca/parse ------------------------------ */

const INDEX = new Map<string, Command>();
for (const c of COMMANDS) {
  INDEX.set(c.name, c);
  for (const a of c.aliases ?? []) INDEX.set(a, c);
}

export function find(name: string): Command | undefined {
  return INDEX.get(name.toLowerCase());
}

/** Nomes oferecidos no Tab e no "você quis dizer" (os segredos ficam de fora). */
const SECRET_NAMES = new Set(['rm', 'exit', 'vim', 'ping', 'hello', '42', 'hack']);
export const COMPLETABLE = COMMANDS.filter((c) => !SECRET_NAMES.has(c.name)).map((c) => c.name);

function distance(a: string, b: string): number {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
  }
  return d[a.length][b.length];
}

export function tokenize(raw: string): string[] {
  return raw.trim().split(/\s+/).filter(Boolean);
}

/** Executa uma linha digitada e devolve os passos da resposta. */
export function execute(raw: string, ctx: Omit<Ctx, 'args'>): Step[] {
  const [name, ...args] = tokenize(raw);
  if (!name) return [];
  const cmd = find(name);
  if (cmd) return cmd.run({ ...ctx, args });

  const guess = COMPLETABLE.map((c) => [c, distance(name.toLowerCase(), c)] as const).sort((a, b) => a[1] - b[1])[0];
  return [
    { text: `bash: ${name}: ${tr(ctx, 'comando não encontrado', 'command not found')}`, tone: 'error' },
    guess && guess[1] <= 2
      ? { text: tr(ctx, `Você quis dizer ${guess[0]}?`, `Did you mean ${guess[0]}?`), tone: 'muted' }
      : { text: tr(ctx, 'Digite help para ver os comandos.', 'Type help to see the commands.'), tone: 'muted' },
  ];
}

/** Opções do Tab para a linha atual. */
export function completions(value: string): { prefix: string; options: string[] } {
  const endsWithSpace = /\s$/.test(value);
  const tokens = tokenize(value);
  if (tokens.length === 0) return { prefix: '', options: [] };
  if (tokens.length === 1 && !endsWithSpace) {
    const word = tokens[0].toLowerCase();
    return { prefix: '', options: COMPLETABLE.filter((c) => c.startsWith(word)) };
  }
  const cmd = find(tokens[0]);
  if (!cmd?.complete) return { prefix: value, options: [] };
  const last = endsWithSpace ? '' : tokens[tokens.length - 1];
  const prefix = value.slice(0, value.length - last.length);
  const opts = cmd.complete();
  // sugestões de várias palavras (ex.: "hire gian") comparam com o resto da linha
  const rest = tokens.slice(1).join(' ') + (endsWithSpace && tokens.length > 1 ? ' ' : '');
  const multi = opts.filter((o) => o.includes(' ') && o.startsWith(rest.toLowerCase()));
  if (multi.length) return { prefix: `${tokens[0]} `, options: multi };
  return { prefix, options: opts.filter((o) => o.startsWith(last.toLowerCase())) };
}

/* -------------------------------- snake -------------------------------- */

const SNAKE_KEY = 'gianos-snake-best';

export function readSnakeBest(): number {
  try {
    return Number(localStorage.getItem(SNAKE_KEY)) || 0;
  } catch {
    return 0;
  }
}

/** Linhas que o terminal mostra quando o jogo acaba (e salva o recorde). */
export function snakeResult(score: number, crashed: boolean, locale: Locale): Step[] {
  const ctx = { locale };
  const best = readSnakeBest();
  const record = score > best;
  if (record) {
    try {
      localStorage.setItem(SNAKE_KEY, String(score));
    } catch {
      /* sem storage */
    }
  }
  return [
    crashed
      ? { text: 'Segmentation fault (core dumped)', tone: 'error' }
      : { text: tr(ctx, 'snake encerrado.', 'snake exited.'), tone: 'muted' },
    {
      parts: [
        { text: tr(ctx, 'Pontos: ', 'Score: '), tone: 'muted' },
        { text: String(score), tone: 'bright' },
        { text: tr(ctx, '  ·  Recorde: ', '  ·  Best: '), tone: 'muted' },
        { text: String(Math.max(best, score)), tone: 'bright' },
      ],
    },
    ...(record && score > 0 ? [{ text: tr(ctx, '★ Novo recorde!', '★ New record!'), tone: 'warn' as Tone }] : []),
    ...(score >= SNAKE_GOAL ? discover(ctx, 'snake') : []),
    { text: tr(ctx, 'Digite snake para jogar de novo.', 'Type snake to play again.'), tone: 'muted' },
  ];
}
