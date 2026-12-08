/**
 * Publica o currículo mestre em public/cv-data.json (lido pelo servidor MCP)
 * e confere que content/cv/padrao.json só aponta para coisas que existem.
 * Roda antes do build (ver "build" no package.json).
 *
 * Usa o próprio Vite para carregar o TypeScript e os .md de content/.
 */
import { createServer } from 'vite';
import { readFile, writeFile } from 'node:fs/promises';

const server = await createServer({
  server: { middlewareMode: true, hmr: false, ws: false },
  appType: 'custom',
  // só carregamos módulos no servidor: sem varrer dependências do navegador
  optimizeDeps: { noDiscovery: true, include: [] },
  logLevel: 'error',
});

try {
  const { buildMasterCv } = await server.ssrLoadModule('/src/cv/master.ts');
  const { validateSpec } = await server.ssrLoadModule('/src/cv/spec.ts');
  const data = buildMasterCv();

  const defaults = JSON.parse(await readFile('content/cv/padrao.json', 'utf8'));
  for (const [lang, spec] of Object.entries(defaults)) {
    const { errors, warnings, pageFill } = validateSpec(data, spec);
    if (errors.length) {
      throw new Error(`content/cv/padrao.json (${lang}):\n - ${errors.join('\n - ')}`);
    }
    warnings.forEach((w) => console.warn(`padrao.json (${lang}): ${w}`));
    console.log(`✓ versão padrão ${lang}: ${Math.round(pageFill * 100)}% da página (estimativa)`);
  }

  await writeFile('public/cv-data.json', JSON.stringify(data, null, 2) + '\n', 'utf8');
  console.log('✓ public/cv-data.json');
} finally {
  await server.close();
}
