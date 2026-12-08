import { describe, expect, it, vi } from 'vitest';
import { completions, execute, snakeResult, SNAKE_GOAL, type Ctx, type Line, type Step } from './commands';

const ctx = (over: Partial<Ctx> = {}): Omit<Ctx, 'args'> => ({
  locale: 'pt',
  theme: 'dark',
  history: [],
  narrow: false,
  navigate: vi.fn(),
  setTheme: vi.fn(),
  setLocale: vi.fn(),
  clear: vi.fn(),
  matrix: vi.fn(),
  snake: vi.fn(),
  ...over,
});

const text = (steps: Step[]) =>
  steps
    .filter((s): s is Line => !('wait' in s) && !('run' in s))
    .map((l) => l.text ?? l.parts?.map((p) => p.text).join('') ?? '')
    .join('\n');

describe('GianOS', () => {
  it('help lista os comandos e avisa dos segredos', () => {
    const out = text(execute('help', ctx()));
    expect(out).toContain('neofetch');
    expect(out).toContain('./career.sh');
    expect(out).toMatch(/secretos/);
    expect(out).not.toContain('hack');
  });

  it('comando desconhecido sugere o mais parecido', () => {
    const out = text(execute('neofech', ctx()));
    expect(out).toContain('comando não encontrado');
    expect(out).toContain('neofetch');
  });

  it('projects lista os projetos do content/ com link', () => {
    const steps = execute('projects', ctx());
    const links = steps.filter((s): s is Line => 'href' in s && !!s.href?.startsWith('/projetos/'));
    expect(links.length).toBeGreaterThan(0);
  });

  it('sudo hire gian leva ao contato e conta como segredo', () => {
    const steps = execute('sudo hire gian', ctx());
    expect(text(steps)).toMatch(/Acesso liberado/);
    expect(steps.some((s) => 'run' in s)).toBe(true);
  });

  it('theme e lang chamam o site', () => {
    const c = ctx();
    execute('theme light', c).forEach((s) => 'run' in s && s.run());
    execute('lang en', c).forEach((s) => 'run' in s && s.run());
    expect(c.setTheme).toHaveBeenCalledWith('light');
    expect(c.setLocale).toHaveBeenCalledWith('en');
  });

  it('responde em inglês', () => {
    expect(text(execute('whoami', ctx({ locale: 'en' })))).toContain('visitor');
  });

  it('Tab completa comandos e argumentos, sem entregar segredos', () => {
    expect(completions('neo').options).toEqual(['neofetch']);
    expect(completions('ha').options).toEqual([]);
    expect(completions('theme l')).toEqual({ prefix: 'theme ', options: ['light'] });
    expect(completions('sudo h').options).toEqual(['hire gian']);
    expect(completions('projects merc').options.every((o) => o.startsWith('merc'))).toBe(true);
  });

  it('snake abre o jogo e o resultado conta o recorde', () => {
    const c = ctx();
    execute('snake', c).forEach((s) => 'run' in s && s.run());
    expect(c.snake).toHaveBeenCalled();
    const out = text(snakeResult(SNAKE_GOAL, true, 'pt'));
    expect(out).toContain('Segmentation fault');
    expect(out).toContain(`Pontos: ${SNAKE_GOAL}`);
  });
});
