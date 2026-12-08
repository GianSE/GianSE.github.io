// Testes da montagem do currículo: o conector MCP depende dessas regras.
import { describe, expect, it } from 'vitest';
import { buildView, decodeSpec, encodeSpec, findSkill, validateSpec } from './spec';
import type { CvData, CvSpec } from './types';

const t = (pt: string, en = pt) => ({ pt, en });

const data: CvData = {
  version: 1,
  person: { name: 'Pessoa', headline: t('Engenharia'), email: 'a@b.c', phone: '0', url: 'u', linkedin: 'l', github: 'g' },
  summary: t('Resumo', 'Summary'),
  objective: t('Objetivo', 'Objective'),
  entries: [
    {
      id: 'job', kind: 'work', role: t('Analista', 'Analyst'), organization: 'Org', area: t('Dados'),
      start: '2025-01', current: true, description: t('Descrição'),
      bullets: [{ id: 'job.1', text: t('Primeiro', 'First') }, { id: 'job.2', text: t('Segundo', 'Second') }],
    },
    {
      id: 'school', kind: 'education', role: t('Curso'), organization: 'Uni', area: t('Formação'),
      start: '2022', end: '2026', current: false, description: t(''), bullets: [],
    },
  ],
  projects: [{ id: 'proj', title: t('Projeto'), summary: t('Resumo do projeto'), description: t('d'), technologies: [], bullets: [] }],
  skills: [{ name: t('Dados', 'Data'), items: [t('PostgreSQL (serving BI)'), t('Ciência de dados', 'Data science')] }],
  languages: [{ name: t('Inglês', 'English'), level: t('Intermediário (B1): detalhes', 'Intermediate (B1): details') }],
};

const spec: CvSpec = {
  v: 1,
  lang: 'pt',
  experience: [{ id: 'job', bullets: ['job.2', { id: 'job.1', text: 'Reescrito' }] }],
  skills: [{ name: 'Dados', items: ['PostgreSQL'] }],
};

describe('validateSpec', () => {
  it('aceita uma receita que só usa o que existe', () => {
    expect(validateSpec(data, spec).errors).toEqual([]);
  });

  it('recusa experiência, bullet, projeto e competência inventados', () => {
    const { errors } = validateSpec(data, {
      v: 1,
      experience: [{ id: 'nasa' }, { id: 'job', bullets: ['job.9'] }],
      projects: [{ id: 'foguete' }],
      skills: [{ name: 'X', items: ['Kubernetes'] }],
    });
    expect(errors).toHaveLength(4);
  });

  it('recusa formação no campo de experiência e texto grande demais', () => {
    const { errors } = validateSpec(data, {
      v: 1,
      summary: 'x'.repeat(2000),
      experience: [{ id: 'school' }],
    });
    expect(errors).toHaveLength(2);
  });
});

describe('buildView', () => {
  it('respeita a ordem, o texto reescrito e o que ficou de fora', () => {
    const view = buildView(data, spec, 'pt');
    expect(view.work[0].bullets.map((b) => b.text)).toEqual(['Segundo', 'Reescrito']);
    expect(view.education).toEqual([]);
    expect(view.projects).toEqual([]);
    expect(view.objective).toBeUndefined();
    expect(view.languages[0].level).toBe('Intermediário (B1)');
  });

  it('sem receita mostra tudo, no idioma pedido', () => {
    const view = buildView(data, null, 'en');
    expect(view.work[0].role).toBe('Analyst');
    expect(view.projects).toHaveLength(1);
  });

  it('acha competência sem acento, caixa ou parêntese', () => {
    expect(findSkill(data, 'postgresql')).toBeDefined();
    expect(findSkill(data, 'ciencia de dados')).toBeDefined();
  });
});

describe('link', () => {
  it('codifica e decodifica a receita', async () => {
    expect(await decodeSpec(await encodeSpec(spec))).toEqual(spec);
  });

  it('rejeita código inválido', async () => {
    await expect(decodeSpec('lixo')).rejects.toThrow();
  });
});
