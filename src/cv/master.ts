import { SITE } from '@/data/site';
import { getAbout, getExperiences, getProjects } from '@/services/content.service';
import type { CvBullet, CvData, L10n } from './types';

/**
 * Monta o currículo mestre a partir de content/ (a fonte de verdade).
 * Usado pela página /curriculo e pelo script que publica /cv-data.json.
 */

const l10n = (pt: string | undefined, en?: string): L10n => ({ pt: pt ?? '', en: en || pt || '' });

function bullets(prefix: string, pt: string[] = [], en: string[] = []): CvBullet[] {
  // id = slug.posição (1, 2, 3...): o mesmo nos dois idiomas, porque as listas pt/en andam juntas.
  return pt.map((text, i) => ({ id: `${prefix}.${i + 1}`, text: l10n(text, en[i]) }));
}

export function buildMasterCv(): CvData {
  const about = getAbout();

  return {
    version: 1,
    person: {
      name: SITE.name,
      headline: l10n(about?.headline ?? SITE.title, about?.headline_en),
      email: SITE.email,
      phone: SITE.phone,
      url: SITE.url,
      linkedin: SITE.linkedinUrl,
      github: SITE.githubUrl,
    },
    summary: l10n(about?.cvSummary, about?.cvSummary_en),
    objective: l10n(about?.cvObjective, about?.cvObjective_en),
    entries: getExperiences().map((e) => ({
      id: e.slug,
      kind: e.area === 'Formação' ? 'education' : 'work',
      role: l10n(e.role, e.role_en),
      organization: e.organization,
      area: l10n(e.area, e.area_en),
      start: e.startDate,
      end: e.endDate,
      current: e.current,
      description: l10n(e.description, e.description_en),
      bullets: bullets(e.slug, e.highlights, e.highlights_en),
    })),
    projects: getProjects().map((p) => ({
      id: p.slug,
      title: l10n(p.title, p.title_en),
      summary: l10n(p.summary || p.description, p.summary_en || p.description_en),
      description: l10n(p.description, p.description_en),
      technologies: p.technologies,
      url: p.demo || p.github || undefined,
      bullets: bullets(p.slug, p.highlights, p.highlights_en),
    })),
    skills: (about?.skills ?? []).map((c) => ({
      name: l10n(c.name, c.name_en),
      items: c.items.map((i) => l10n(i.name, i.name_en)),
    })),
    languages: (about?.languages ?? []).map((l) => ({
      name: l10n(l.name, l.name_en),
      level: l10n(l.level, l.level_en),
    })),
  };
}
