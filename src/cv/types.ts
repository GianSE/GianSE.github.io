/**
 * Currículo montável: tipos compartilhados entre o site (/curriculo), o
 * script que publica /cv-data.json e o servidor MCP (mcp/).
 *
 * Este arquivo e o spec.ts NÃO podem importar nada com '@/' nem código do
 * navegador: o Worker do MCP importa os dois direto daqui.
 */

export type Lang = 'pt' | 'en';

/** Texto nos dois idiomas (en cai para pt quando não há tradução). */
export interface L10n {
  pt: string;
  en: string;
}

/** Um bullet do mestre. O id é estável enquanto a ordem dos bullets no .md não mudar. */
export interface CvBullet {
  id: string;
  text: L10n;
}

export interface CvEntry {
  /** slug do arquivo em content/experiences */
  id: string;
  kind: 'work' | 'education';
  role: L10n;
  organization: string;
  area: L10n;
  start: string;
  end?: string;
  current: boolean;
  description: L10n;
  bullets: CvBullet[];
}

export interface CvProject {
  /** slug do arquivo em content/projects */
  id: string;
  title: L10n;
  summary: L10n;
  description: L10n;
  technologies: string[];
  url?: string;
  bullets: CvBullet[];
}

export interface CvSkillCategory {
  name: L10n;
  items: L10n[];
}

export interface CvLanguage {
  name: L10n;
  level: L10n;
}

export interface CvPerson {
  name: string;
  headline: L10n;
  email: string;
  phone: string;
  url: string;
  linkedin: string;
  github: string;
}

/** O currículo mestre: tudo o que já foi feito. Publicado em /cv-data.json. */
export interface CvData {
  version: 1;
  person: CvPerson;
  summary: L10n;
  objective: L10n;
  entries: CvEntry[];
  projects: CvProject[];
  skills: CvSkillCategory[];
  languages: CvLanguage[];
}

/* ------------------------------------------------------------------ */

/** Um bullet escolhido: só o id, ou o id com o texto reescrito para a vaga. */
export type SpecBullet = string | { id: string; text: string };

export interface SpecEntry {
  id: string;
  /** mostra a descrição do mestre (padrão: não) */
  description?: boolean;
  /** bullets na ordem desejada; ausente = todos os do mestre */
  bullets?: SpecBullet[];
}

export interface SpecSkillLine {
  /** rótulo livre da linha (ex.: "Dados") */
  name: string;
  /** itens que existem nas competências do mestre */
  items: string[];
}

/**
 * Receita de uma versão montada. Vai codificada no link (?v=...).
 * Seção ausente = seção fora do currículo.
 */
export interface CvSpec {
  v: 1;
  lang?: Lang;
  /** só um rótulo para você (aparece na barra, não no currículo) */
  vaga?: string;
  headline?: string;
  summary?: string;
  /** texto próprio para a vaga; ausente = sem objetivo */
  objective?: string;
  experience?: SpecEntry[];
  education?: SpecEntry[];
  projects?: SpecEntry[];
  skills?: SpecSkillLine[];
  /** padrão: true */
  languages?: boolean;
  /** foto no cabeçalho, para vagas que pedem (padrão: false) */
  photo?: boolean;
}

/* ------------------------------------------------------------------ */

/** O que a página desenha: já no idioma certo e só com o que entra. */
export interface ViewEntry {
  id: string;
  role: string;
  organization: string;
  start: string;
  end?: string;
  current: boolean;
  description?: string;
  bullets: { id: string; text: string }[];
}

export interface ViewProject {
  id: string;
  title: string;
  summary: string;
  technologies: string[];
  url?: string;
  bullets: { id: string; text: string }[];
}

export interface CvView {
  lang: Lang;
  photo?: boolean;
  person: CvPerson;
  headline: string;
  summary?: string;
  objective?: string;
  work: ViewEntry[];
  education: ViewEntry[];
  projects: ViewProject[];
  skills: { name: string; items: string[] }[];
  languages: { name: string; level: string }[];
}
