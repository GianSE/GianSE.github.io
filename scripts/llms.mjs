/**
 * Texto do portfólio para modelos de linguagem (https://llmstxt.org):
 * /llms.txt em português e /llms-en.txt em inglês, gerados do currículo mestre.
 * O telefone fica de fora de propósito: este arquivo é fácil de coletar.
 */

const T = {
  pt: {
    about: 'Sobre', objective: 'Objetivo', work: 'Experiência', education: 'Formação',
    projects: 'Projetos', skills: 'Competências', languages: 'Idiomas', contact: 'Contato',
    now: 'atual', tech: 'Tecnologias', page: 'Página', link: 'Link', form: 'Formulário de contato',
    cv: 'Currículo completo', pdf: 'Currículo em PDF (1 página)', other: 'English version', otherFile: '/llms-en.txt',
    note: 'Este arquivo é a versão em texto do portfólio, escrita para assistentes de IA e outros leitores automáticos. Tudo aqui vem da mesma fonte das páginas do site.',
  },
  en: {
    about: 'About', objective: 'Goal', work: 'Experience', education: 'Education',
    projects: 'Projects', skills: 'Skills', languages: 'Languages', contact: 'Contact',
    now: 'present', tech: 'Technologies', page: 'Page', link: 'Link', form: 'Contact form',
    cv: 'Full résumé', pdf: 'One-page résumé (PDF)', other: 'Versão em português', otherFile: '/llms.txt',
    note: 'This file is the plain-text version of the portfolio, written for AI assistants and other automated readers. Everything here comes from the same source as the website.',
  },
};

export function llmsText(data, lang) {
  const t = T[lang];
  const p = (v) => v?.[lang] || v?.pt || '';
  const site = data.person.url;
  const entry = (e) => [
    `### ${p(e.role)} | ${e.organization}`,
    `${e.start.slice(0, 7)} - ${e.current ? t.now : (e.end ?? '').slice(0, 7)}`,
    p(e.description),
    ...e.bullets.map((b) => `- ${p(b.text)}`),
  ].filter(Boolean).join('\n');
  const project = (x) => [
    `### ${p(x.title)}`,
    p(x.description) || p(x.summary),
    ...x.bullets.map((b) => `- ${p(b.text)}`),
    x.technologies.length ? `${t.tech}: ${x.technologies.join(', ')}` : '',
    `${t.page}: ${site}/projetos/${x.id}`,
    x.url ? `${t.link}: ${x.url}` : '',
  ].filter(Boolean).join('\n');
  const section = (title, body) => (body ? `## ${title}

${body}` : '');

  return [
    `# ${data.person.name}`,
    `> ${p(data.person.headline)}`,
    t.note,
    section(t.about, p(data.summary)),
    section(t.objective, p(data.objective)),
    section(t.work, data.entries.filter((e) => e.kind === 'work').map(entry).join('\n\n')),
    section(t.education, data.entries.filter((e) => e.kind === 'education').map(entry).join('\n\n')),
    section(t.projects, data.projects.map(project).join('\n\n')),
    section(t.skills, data.skills.map((c) => `- ${p(c.name)}: ${c.items.map(p).join(', ')}`).join('\n')),
    section(t.languages, data.languages.map((l) => `- ${p(l.name)}: ${p(l.level)}`).join('\n')),
    section(t.contact, [
      `- E-mail: ${data.person.email}`,
      `- LinkedIn: ${data.person.linkedin}`,
      `- GitHub: ${data.person.github}`,
      `- [${t.form}](${site}/#contact)`,
    ].join('\n')),
    section('Links', [
      `- [${t.cv}](${site}/curriculo)`,
      `- [${t.pdf}](${site}/cv-${lang}.pdf)`,
      `- [${t.other}](${site}${t.otherFile})`,
    ].join('\n')),
  ].filter(Boolean).join('\n\n') + '\n';
}
