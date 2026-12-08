import { lazy, Suspense, useCallback, useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Section } from '@/components/Section/Section';
import { fadeInUp, viewportOnce } from '@/animations/variants';
import { useLocale } from '@/hooks/useLocale';
import { useTheme } from '@/hooks/useTheme';
import { completions, execute, snakeResult, type Line, type Step, type Tone } from './commands';
import { Matrix } from './Matrix';
import styles from './Terminal.module.css';

// o jogo só é baixado quando alguém digita snake
const Snake = lazy(() => import('./Snake'));

type Entry = { id: number; cmd: string } | { id: number; line: Line };

const SUGGESTIONS = ['help', 'neofetch', './career.sh', 'projects', 'snake', 'sudo hire gian'];
const MAX_ENTRIES = 400;
const TYPE_DELAY = 35; // ms por caractere quando o terminal digita sozinho

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

const TONE: Record<Tone, string> = {
  out: styles.out,
  muted: styles.muted,
  accent: styles.accent,
  bright: styles.bright,
  ok: styles.ok,
  warn: styles.warn,
  error: styles.error,
};

function LineView({ line }: { line: Line }) {
  const content: ReactNode = line.parts
    ? line.parts.map((p, i) => (
        <span key={i} className={TONE[p.tone ?? 'out']}>
          {p.text}
        </span>
      ))
    : line.text || ' ';
  const className = [styles.line, TONE[line.tone ?? 'out'], line.pre ? styles.pre : ''].join(' ');

  if (line.href?.startsWith('/')) {
    return (
      <Link to={line.href} className={`${className} ${styles.link}`}>
        {content}
      </Link>
    );
  }
  if (line.href) {
    return (
      <a href={line.href} target="_blank" rel="noopener noreferrer" className={`${className} ${styles.link}`}>
        {content}
      </a>
    );
  }
  return <div className={className}>{content}</div>;
}

export function Terminal() {
  const { locale, setLocale } = useLocale();
  const { theme, setTheme } = useTheme();
  const navigate = useNavigate();
  const pt = locale === 'pt';

  const [entries, setEntries] = useState<Entry[]>([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [booted, setBooted] = useState(false);
  const [matrixOn, setMatrixOn] = useState(false);
  const [gameOn, setGameOn] = useState(false);

  const rootRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const nextId = useRef(0);
  const history = useRef<string[]>([]);
  const histPos = useRef(-1);
  const draft = useRef('');
  const runToken = useRef(0);

  /* ------------------------------ saída ------------------------------ */

  const push = useCallback((item: { cmd: string } | { line: Line }) => {
    setEntries((list) => {
      const entry = { id: nextId.current++, ...item } as Entry;
      if ('line' in item && item.line.replace && list.length && 'line' in list[list.length - 1]) {
        return [...list.slice(0, -1), entry];
      }
      const next = [...list, entry];
      return next.length > MAX_ENTRIES ? next.slice(-MAX_ENTRIES) : next;
    });
  }, []);

  const clear = useCallback(() => setEntries([]), []);

  // rola só a janela do terminal, nunca a página
  useEffect(() => {
    const body = bodyRef.current;
    if (body) body.scrollTop = body.scrollHeight;
  }, [entries, busy]);

  /** Roda os passos em ordem. Até a primeira pausa tudo acontece no mesmo clique (pop-ups liberados). */
  const play = useCallback(
    async (steps: Step[]) => {
      const token = ++runToken.current;
      const skipWaits = reducedMotion();
      for (const step of steps) {
        if (token !== runToken.current) return;
        if ('wait' in step) {
          if (skipWaits) continue;
          setBusy(true);
          await sleep(step.wait);
          continue;
        }
        if ('run' in step) {
          step.run();
          continue;
        }
        push({ line: step });
      }
      if (token === runToken.current) setBusy(false);
    },
    [push],
  );

  const run = useCallback(
    (raw: string) => {
      const value = raw.trim();
      push({ cmd: value });
      if (!value) return;
      if (history.current[history.current.length - 1] !== value) history.current.push(value);
      histPos.current = -1;
      const narrow = (bodyRef.current?.clientWidth ?? 700) < 560;
      void play(
        execute(value, {
          locale,
          theme,
          narrow,
          history: history.current,
          navigate,
          setTheme,
          setLocale,
          clear,
          matrix: () => (reducedMotion() ? undefined : setMatrixOn(true)),
          snake: () => setGameOn(true),
        }),
      );
      if (reducedMotion() && /^matrix\b/i.test(value)) {
        push({ line: { text: pt ? 'Animação desligada: seu sistema pede menos movimento.' : 'Animation off: your system asks for reduced motion.', tone: 'muted' } });
      }
    },
    [clear, locale, navigate, play, push, pt, setLocale, setTheme, theme],
  );

  /** Digita o comando na linha, como se fosse uma pessoa, e executa. */
  const typeAndRun = useCallback(
    async (cmd: string) => {
      if (busy) return;
      const token = ++runToken.current;
      if (!reducedMotion()) {
        setBusy(true);
        for (let i = 1; i <= cmd.length; i++) {
          setInput(cmd.slice(0, i));
          await sleep(TYPE_DELAY);
          if (token !== runToken.current) return;
        }
        await sleep(150);
      }
      setInput('');
      setBusy(false);
      run(cmd);
    },
    [busy, run],
  );

  /* ------------------------------ boot ------------------------------ */

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setBooted(true);
          obs.disconnect();
        }
      },
      { threshold: 0.3 },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    if (!booted) return;
    void (async () => {
      await play([
        { text: 'GianOS 1.0 LTS (tty1)', tone: 'muted' },
        { wait: 300 },
        { text: pt ? 'Bem-vindo, visitante.' : 'Welcome, visitor.', tone: 'bright' },
        { text: pt ? 'Digite help para ver os comandos, ou toque num deles aqui embaixo.' : 'Type help to see the commands, or tap one below.', tone: 'muted' },
        { wait: 500 },
      ]);
      void typeAndRun('neofetch');
    })();
    // o boot roda uma vez só, no idioma da primeira visita
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [booted]);

  /* ------------------------------ teclado ------------------------------ */

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.ctrlKey && (e.key === 'c' || e.key === 'C') && !window.getSelection()?.toString()) {
      e.preventDefault();
      runToken.current++;
      push({ cmd: `${input}^C` });
      setInput('');
      setBusy(false);
      return;
    }
    if (e.ctrlKey && (e.key === 'l' || e.key === 'L')) {
      e.preventDefault();
      clear();
      return;
    }
    if (busy) {
      if (e.key === 'Enter' || e.key === 'Tab') e.preventDefault();
      return;
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      run(input);
      setInput('');
      return;
    }
    if (e.key === 'Tab') {
      e.preventDefault();
      const { prefix, options } = completions(input);
      if (options.length === 1) {
        setInput(`${prefix}${options[0]} `);
      } else if (options.length > 1) {
        let common = options[0];
        for (const o of options) while (!o.startsWith(common)) common = common.slice(0, -1);
        const typed = input.slice(prefix.length);
        if (common.length > typed.trim().length) setInput(prefix + common);
        else {
          push({ cmd: input });
          push({ line: { text: options.join('   '), tone: 'accent' } });
        }
      }
      return;
    }
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      const list = history.current;
      if (!list.length) return;
      e.preventDefault();
      if (histPos.current === -1) draft.current = input;
      let pos = histPos.current === -1 ? list.length : histPos.current;
      pos = e.key === 'ArrowUp' ? Math.max(0, pos - 1) : pos + 1;
      if (pos >= list.length) {
        histPos.current = -1;
        setInput(draft.current);
      } else {
        histPos.current = pos;
        setInput(list[pos]);
      }
    }
  };

  const focusInput = () => {
    if (window.getSelection()?.toString()) return; // deixa copiar texto
    inputRef.current?.focus({ preventScroll: true });
  };

  const closeGame = useCallback(
    (score: number, crashed: boolean) => {
      setGameOn(false);
      void play(snakeResult(score, crashed, locale));
      inputRef.current?.focus({ preventScroll: true });
    },
    [locale, play],
  );

  const closeMatrix = useCallback(() => {
    setMatrixOn(false);
    push({ line: { text: pt ? 'Você voltou para o mundo real.' : 'You are back in the real world.', tone: 'muted' } });
    inputRef.current?.focus({ preventScroll: true });
  }, [push, pt]);

  /* ------------------------------ tela ------------------------------ */

  const prompt = (
    <span className={styles.prompt} aria-hidden="true">
      <span className={styles.host}>gian@gianos</span>
      <span className={styles.path}>:~</span>$
    </span>
  );

  return (
    <Section id="terminal" eyebrow="// gianos">
      <motion.div
        ref={rootRef}
        className={styles.terminal}
        variants={fadeInUp}
        initial="hidden"
        whileInView="visible"
        viewport={viewportOnce}
      >
        <div className={styles.topBar}>
          <div className={styles.dots} aria-hidden="true">
            <span className={styles.dot} style={{ background: '#ff5f56' }} />
            <span className={styles.dot} style={{ background: '#ffbd2e' }} />
            <span className={styles.dot} style={{ background: '#27c93f' }} />
          </div>
          <span className={styles.title}>gian@gianos: ~ (bash)</span>
        </div>

        {gameOn && (
          <Suspense fallback={<div className={styles.game}><span className={styles.muted}>loading...</span></div>}>
            <Snake locale={locale} onExit={closeGame} />
          </Suspense>
        )}

        {/* clique em qualquer lugar da janela leva ao prompt */}
        <div ref={bodyRef} className={`${styles.body} ${gameOn ? styles.hiddenBody : ''}`} onClick={focusInput}>
          <div role="log" aria-live="polite" aria-label={pt ? 'Saída do terminal' : 'Terminal output'}>
            {entries.map((entry) =>
              'cmd' in entry ? (
                <div key={entry.id} className={styles.cmdLine}>
                  {prompt}
                  <span className={styles.cmd}>{entry.cmd}</span>
                </div>
              ) : (
                <LineView key={entry.id} line={entry.line} />
              ),
            )}
          </div>

          <div className={`${styles.cmdLine} ${busy && !input ? styles.hidden : ''}`}>
            {prompt}
            <label htmlFor="gianos-input" className="sr-only">
              {pt ? 'Digite um comando' : 'Type a command'}
            </label>
            <input
              id="gianos-input"
              ref={inputRef}
              className={styles.input}
              value={input}
              onChange={(e) => !busy && setInput(e.target.value)}
              onKeyDown={onKeyDown}
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="off"
              spellCheck={false}
              enterKeyHint="go"
              readOnly={busy}
            />
          </div>
        </div>
      </motion.div>

      <div className={styles.suggestions}>
        <span className={styles.suggestLabel}>{pt ? 'Experimente:' : 'Try:'}</span>
        {SUGGESTIONS.map((cmd) => (
          <button key={cmd} type="button" className={styles.chip} onClick={() => void typeAndRun(cmd)} disabled={busy || gameOn}>
            {cmd}
          </button>
        ))}
      </div>

      {matrixOn && <Matrix label={pt ? 'Esc para sair' : 'Esc to quit'} onClose={closeMatrix} />}
    </Section>
  );
}
