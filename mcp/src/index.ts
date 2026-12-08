/**
 * Servidor MCP do currículo (Cloudflare Worker), usado como conector
 * personalizado no Claude.
 *
 * Duas ferramentas, só leitura (nada é gravado em lugar nenhum):
 *   ler_curriculo_completo  devolve o currículo mestre com os identificadores
 *   montar_curriculo        valida a receita para a vaga e devolve o link pronto
 *
 * Transporte "Streamable HTTP" sem sessão: cada POST responde JSON direto.
 * Os dados vêm do site (/cv-data.json), então editar content/ e dar push já
 * atualiza o que o Claude enxerga.
 */
import { buildView, encodeSpec, LIMITS, validateSpec } from '../../src/cv/spec';
import type { CvData, CvSpec, SpecBullet, SpecEntry } from '../../src/cv/types';

interface Env {
  /** endereço do site (sem barra no fim) */
  SITE_URL?: string;
}

const DEFAULT_SITE = 'https://gianse.github.io';
const PROTOCOLS = ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05'];
const MAX_BODY = 100_000;

const INSTRUCTIONS = `Monta currículos focados em uma vaga a partir do currículo mestre da pessoa.

Fluxo: 1) chame ler_curriculo_completo; 2) compare com a descrição da vaga; 3) chame montar_curriculo; 4) entregue o link e diga o que entrou, o que ficou de fora e quais requisitos da vaga o currículo não cobre.

Regras:
- Nunca invente experiência, tecnologia, número, cargo ou resultado. Reescrever é dizer o mesmo fato com foco na vaga, usando o vocabulário dela quando for verdade.
- O currículo precisa caber em 1 página: cerca de 4 a 6 bullets na experiência principal, até 3 projetos e 3 a 4 linhas de competências.
- Ordene bullets e competências pelo que a vaga mais pede.
- Escreva direto, sem travessões e sem frases infladas.
- Use o idioma da vaga ("pt" ou "en"); ao reescrever, escreva nesse idioma.
- Sem foto, a não ser que a vaga peça ou a pessoa peça ("photo": true).
- Requisito que a pessoa não tem fica de fora do currículo e é apontado na resposta.`;

const bulletSchema = {
  anyOf: [
    { type: 'string', description: 'id do bullet, mantendo o texto original' },
    {
      type: 'object',
      properties: {
        id: { type: 'string' },
        text: { type: 'string', description: `texto reescrito para a vaga (máx. ${LIMITS.bullet} caracteres)` },
      },
      required: ['id', 'text'],
    },
  ],
};

const entrySchema = {
  type: 'object',
  properties: {
    id: { type: 'string', description: 'id da experiência, formação ou projeto no mestre' },
    bullets: { type: 'array', items: bulletSchema, description: 'na ordem desejada' },
    description: { type: 'boolean', description: 'incluir a descrição do mestre (padrão false)' },
  },
  required: ['id'],
};

const TOOLS = [
  {
    name: 'ler_curriculo_completo',
    title: 'Ler currículo completo',
    description:
      'Devolve o currículo mestre inteiro (experiências, formação, projetos, competências e idiomas) com os ids usados por montar_curriculo.',
    inputSchema: { type: 'object', properties: {} },
    annotations: { readOnlyHint: true },
  },
  {
    name: 'montar_curriculo',
    title: 'Montar currículo para a vaga',
    description:
      'Monta uma versão do currículo para uma vaga e devolve o link da página, onde dá para conferir, ajustar e baixar o PDF. Só aceita ids e competências que existem no mestre. Seção omitida fica fora do currículo.',
    inputSchema: {
      type: 'object',
      properties: {
        vaga: { type: 'string', description: 'nome curto da vaga e da empresa (aparece só para o dono)' },
        lang: { type: 'string', enum: ['pt', 'en'] },
        headline: { type: 'string', description: `título abaixo do nome (máx. ${LIMITS.headline})` },
        summary: { type: 'string', description: `resumo focado na vaga (máx. ${LIMITS.summary})` },
        objective: { type: 'string', description: 'opcional; só quando ajudar' },
        experience: { type: 'array', items: entrySchema },
        education: { type: 'array', items: entrySchema },
        projects: { type: 'array', items: entrySchema },
        skills: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              name: { type: 'string', description: 'rótulo da linha' },
              items: { type: 'array', items: { type: 'string' }, description: 'competências do mestre' },
            },
            required: ['name', 'items'],
          },
        },
        languages: { type: 'boolean', description: 'incluir idiomas (padrão true)' },
        photo: { type: 'boolean', description: 'foto no cabeçalho; só quando a vaga pedir ou a pessoa quiser (padrão false)' },
      },
      required: ['vaga', 'lang', 'summary', 'experience', 'skills'],
    },
    annotations: { readOnlyHint: true },
  },
];

/* ------------------------------- Dados ------------------------------- */

const siteUrl = (env: Env) => (env.SITE_URL || DEFAULT_SITE).replace(/\/$/, '');

async function loadData(env: Env): Promise<CvData> {
  const res = await fetch(`${siteUrl(env)}/cv-data.json`, { headers: { accept: 'application/json' } });
  if (!res.ok) throw new Error(`Não consegui ler o currículo no site (HTTP ${res.status}).`);
  return (await res.json()) as CvData;
}

/** Mestre em texto compacto, com os ids. */
function describe(data: CvData): string {
  const out: string[] = [];
  const both = (x: { pt: string; en: string }) => (x.en && x.en !== x.pt ? `${x.pt}\n    en: ${x.en}` : x.pt);
  out.push(`# ${data.person.name}`, `Título atual: ${data.person.headline.pt} / ${data.person.headline.en}`);
  out.push('', '## Resumo atual', both(data.summary), '', '## Objetivo atual', both(data.objective));

  for (const [kind, title] of [['work', 'Experiência (campo "experience")'], ['education', 'Formação (campo "education")']] as const) {
    out.push('', `## ${title}`);
    for (const e of data.entries.filter((x) => x.kind === kind)) {
      out.push('', `### id: ${e.id}`, `${e.role.pt} / ${e.role.en} | ${e.organization} | ${e.start} a ${e.current ? 'atual' : e.end ?? ''}`);
      out.push(both(e.description));
      for (const b of e.bullets) out.push(`- [${b.id}] ${both(b.text)}`);
    }
  }

  out.push('', '## Projetos (campo "projects")');
  for (const p of data.projects) {
    out.push('', `### id: ${p.id}`, `${p.title.pt}${p.url ? ` | ${p.url}` : ''}`, both(p.description), `Tecnologias: ${p.technologies.join(', ')}`);
    for (const b of p.bullets) out.push(`- [${b.id}] ${both(b.text)}`);
  }

  out.push('', '## Competências (campo "skills": use estes nomes)');
  for (const c of data.skills) out.push(`- ${c.name.pt}: ${c.items.map((i) => i.pt).join('; ')}`);
  out.push('', '## Idiomas');
  for (const l of data.languages) out.push(`- ${l.name.pt}: ${l.level.pt}`);
  return out.join('\n');
}

/**
 * Grava no link o texto de cada bullet, mesmo os não reescritos. Assim um
 * link já enviado não muda se os bullets do mestre forem reordenados.
 */
function freezeBullets(data: CvData, spec: CvSpec): CvSpec {
  const lang = spec.lang ?? 'pt';
  const source = new Map(
    [...data.entries, ...data.projects].flatMap((e) => e.bullets.map((b) => [b.id, b.text[lang] || b.text.pt] as const)),
  );
  const freeze = (list?: SpecEntry[]) =>
    list?.map((e) => ({
      ...e,
      bullets: e.bullets?.map((b: SpecBullet) => (typeof b === 'string' ? { id: b, text: source.get(b) ?? '' } : b)),
    }));
  return { ...spec, experience: freeze(spec.experience), education: freeze(spec.education), projects: freeze(spec.projects) };
}

/* ----------------------------- Ferramentas ----------------------------- */

const text = (value: string, isError = false) => ({ content: [{ type: 'text', text: value }], isError });

async function callTool(env: Env, name: string, args: Record<string, unknown>) {
  const data = await loadData(env);

  if (name === 'ler_curriculo_completo') return text(describe(data));

  const spec = { ...args, v: 1 } as unknown as CvSpec;
  // formato errado (ex.: string onde vai lista) vira mensagem, não erro 500
  for (const key of ['experience', 'education', 'projects', 'skills'] as const) {
    if (spec[key] !== undefined && !Array.isArray(spec[key])) return text(`"${key}" precisa ser uma lista.`, true);
  }
  const { errors, warnings, pageFill } = validateSpec(data, spec);
  if (errors.length) return text(`Currículo não montado. Corrija e chame de novo:\n- ${errors.join('\n- ')}`, true);

  const frozen = freezeBullets(data, spec);
  const link = `${siteUrl(env)}/curriculo?v=${await encodeSpec(frozen)}`;
  const view = buildView(data, frozen, spec.lang ?? 'pt');

  return text(
    [
      `Currículo montado: ${link}`,
      '',
      `Ocupa cerca de ${Math.round(pageFill * 100)}% de uma página (estimativa).`,
      `Experiências: ${view.work.map((e) => `${e.organization} (${e.bullets.length})`).join(', ') || 'nenhuma'}`,
      `Projetos: ${view.projects.map((p) => p.title).join(', ') || 'nenhum'}`,
      ...(warnings.length ? ['', 'Avisos:', ...warnings.map((w) => `- ${w}`)] : []),
      '',
      'No link: conferir, ajustar em "Montar" e salvar em "Baixar PDF".',
    ].join('\n'),
  );
}

/* ------------------------------ Protocolo ------------------------------ */

interface RpcMessage {
  jsonrpc: '2.0';
  id?: string | number | null;
  method?: string;
  params?: Record<string, unknown>;
}

const ok = (id: RpcMessage['id'], result: unknown) => ({ jsonrpc: '2.0', id, result });
const fail = (id: RpcMessage['id'], code: number, message: string) => ({ jsonrpc: '2.0', id, error: { code, message } });

async function handle(env: Env, msg: RpcMessage) {
  // notificações (sem id) e respostas do cliente não pedem retorno
  if (msg.id === undefined || msg.id === null || !msg.method) return null;

  switch (msg.method) {
    case 'initialize': {
      const asked = String(msg.params?.protocolVersion ?? '');
      return ok(msg.id, {
        protocolVersion: PROTOCOLS.includes(asked) ? asked : PROTOCOLS[0],
        capabilities: { tools: {} },
        serverInfo: { name: 'curriculo', title: 'Currículo montável', version: '1.0.0' },
        instructions: INSTRUCTIONS,
      });
    }
    case 'ping':
      return ok(msg.id, {});
    case 'tools/list':
      return ok(msg.id, { tools: TOOLS });
    case 'tools/call': {
      const name = String(msg.params?.name ?? '');
      if (!TOOLS.some((t) => t.name === name)) return fail(msg.id, -32602, `Ferramenta desconhecida: ${name}`);
      try {
        return ok(msg.id, await callTool(env, name, (msg.params?.arguments ?? {}) as Record<string, unknown>));
      } catch (e) {
        return ok(msg.id, text(e instanceof Error ? e.message : 'Erro inesperado.', true));
      }
    }
    default:
      return fail(msg.id, -32601, `Método não suportado: ${msg.method}`);
  }
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const { pathname } = new URL(request.url);
    if (pathname !== '/mcp') {
      return pathname === '/'
        ? new Response('Servidor MCP do currículo. Endereço do conector: /mcp\n', { headers: { 'content-type': 'text/plain; charset=utf-8' } })
        : new Response('Not found', { status: 404 });
    }
    if (request.method !== 'POST') return new Response('Method not allowed', { status: 405, headers: { allow: 'POST' } });

    const raw = await request.text();
    if (raw.length > MAX_BODY) return json(fail(null, -32600, 'Requisição grande demais.'), 413);

    let body: RpcMessage | RpcMessage[];
    try {
      body = JSON.parse(raw);
    } catch {
      return json(fail(null, -32700, 'JSON inválido.'), 400);
    }

    const batch = Array.isArray(body);
    const messages = (batch ? body : [body]) as RpcMessage[];
    if (messages.length > 10 || messages.some((m) => !m || typeof m !== 'object')) {
      return json(fail(null, -32600, 'Requisição inválida.'), 400);
    }
    const replies = (await Promise.all(messages.map((m) => handle(env, m)))).filter(Boolean);
    if (replies.length === 0) return new Response(null, { status: 202 });
    return json(batch ? replies : replies[0]);
  },
};
