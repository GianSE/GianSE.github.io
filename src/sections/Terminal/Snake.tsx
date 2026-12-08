/**
 * snake: o jogo da cobrinha dentro do GianOS.
 * Carregado só quando alguém digita "snake" (lazy), para não pesar na página.
 * A cobra come a stack do Gian; cada item mostra o nome ao ser comido.
 */
import { useCallback, useEffect, useLayoutEffect, useReducer, useRef, useState, type TouchEvent } from 'react';
import type { Locale } from '@/types/locale';
import { readSnakeBest, SNAKE_GOAL } from './commands';
import styles from './Terminal.module.css';

type Pt = { x: number; y: number };
type State = 'ready' | 'run' | 'pause' | 'dead';

const FOODS: [string, string][] = [
  ['Py', 'Python'],
  ['TS', 'TypeScript'],
  ['PG', 'PostgreSQL'],
  ['Nd', 'Node.js'],
  ['Rx', 'React'],
  ['Dk', 'Docker'],
  ['DB', 'DuckDB'],
  ['Pl', 'Polars'],
  ['PF', 'Prefect'],
  ['ML', 'Machine Learning'],
  ['AI', 'Claude + MCP'],
  ['SQ', 'SQL'],
];

const DIRS: Record<string, Pt> = {
  ArrowUp: { x: 0, y: -1 }, w: { x: 0, y: -1 }, W: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 }, s: { x: 0, y: 1 }, S: { x: 0, y: 1 },
  ArrowLeft: { x: -1, y: 0 }, a: { x: -1, y: 0 }, A: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 }, d: { x: 1, y: 0 }, D: { x: 1, y: 0 },
};
const UP = DIRS.ArrowUp, DOWN = DIRS.ArrowDown, LEFT = DIRS.ArrowLeft, RIGHT = DIRS.ArrowRight;

interface Game {
  cols: number;
  rows: number;
  snake: Pt[];
  dir: Pt;
  queue: Pt[];
  food: Pt;
  foodIdx: number;
  score: number;
  state: State;
  eaten: string;
}

function placeFood(g: Pick<Game, 'cols' | 'rows' | 'snake'>): Pt {
  const free: Pt[] = [];
  for (let y = 0; y < g.rows; y++) {
    for (let x = 0; x < g.cols; x++) {
      if (!g.snake.some((p) => p.x === x && p.y === y)) free.push({ x, y });
    }
  }
  return free[Math.floor(Math.random() * free.length)] ?? { x: 0, y: 0 };
}

function newGame(cols: number, rows: number): Game {
  const y = Math.floor(rows / 2);
  const x = Math.floor(cols / 3);
  const snake = [{ x, y }, { x: x - 1, y }, { x: x - 2, y }];
  return {
    cols, rows, snake, dir: RIGHT, queue: [],
    food: placeFood({ cols, rows, snake }),
    foodIdx: Math.floor(Math.random() * FOODS.length),
    score: 0, state: 'ready', eaten: '',
  };
}

interface SnakeProps {
  locale: Locale;
  onExit: (score: number, crashed: boolean) => void;
}

export default function Snake({ locale, onExit }: SnakeProps) {
  const pt = locale === 'pt';
  const areaRef = useRef<HTMLDivElement>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  const probeRef = useRef<HTMLSpanElement>(null);
  const game = useRef<Game | null>(null);
  const touch = useRef<Pt | null>(null);
  const exited = useRef(false);
  const [, redraw] = useReducer((n: number) => n + 1, 0);
  const [best] = useState(readSnakeBest);

  const exit = useCallback(
    (crashed: boolean) => {
      if (exited.current) return;
      exited.current = true;
      onExit(game.current?.score ?? 0, crashed);
    },
    [onExit],
  );

  /* mede quantas células cabem na janela */
  useLayoutEffect(() => {
    const board = boardRef.current;
    const probe = probeRef.current;
    if (!board || !probe) return;
    const cell = probe.getBoundingClientRect();
    const cols = Math.max(12, Math.min(32, Math.floor((board.clientWidth - 4) / cell.width)));
    const rows = Math.max(9, Math.min(18, Math.floor((board.clientHeight - 4) / cell.height)));
    game.current = newGame(cols, rows);
    redraw();
  }, []);

  /* comandos: começa, vira, pausa */
  const turn = useCallback((d: Pt) => {
    const g = game.current;
    if (!g || g.state === 'dead') return;
    const last = g.queue[g.queue.length - 1] ?? g.dir;
    // ré não vale (e a mesma direção só começa ou retoma o jogo)
    if ((last.x + d.x === 0 && last.y + d.y === 0) || (last.x === d.x && last.y === d.y)) {
      if (g.state !== 'run') { g.state = 'run'; redraw(); }
      return;
    }
    if (g.queue.length < 3) g.queue.push(d);
    if (g.state !== 'run') { g.state = 'run'; redraw(); }
  }, []);

  const togglePause = useCallback(() => {
    const g = game.current;
    if (!g) return;
    if (g.state === 'run') g.state = 'pause';
    else if (g.state === 'pause' || g.state === 'ready') g.state = 'run';
    redraw();
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'q' || e.key === 'Q') {
        e.preventDefault();
        exit(false);
        return;
      }
      if (e.key === ' ' || e.key === 'p' || e.key === 'P') {
        e.preventDefault();
        togglePause();
        return;
      }
      const d = DIRS[e.key];
      if (d) {
        e.preventDefault(); // setas não rolam a página enquanto joga
        turn(d);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [exit, togglePause, turn]);

  /* pausa sozinho se a aba perde o foco ou o terminal sai da tela */
  useEffect(() => {
    const pause = () => {
      const g = game.current;
      if (g?.state === 'run') { g.state = 'pause'; redraw(); }
    };
    const onVisibility = () => document.hidden && pause();
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('blur', pause);
    const obs = new IntersectionObserver(([entry]) => !entry.isIntersecting && pause(), { threshold: 0.5 });
    if (areaRef.current) obs.observe(areaRef.current);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('blur', pause);
      obs.disconnect();
    };
  }, []);

  /* o relógio do jogo: acelera conforme os pontos */
  const state = game.current?.state;
  const score = game.current?.score ?? 0;
  useEffect(() => {
    if (state !== 'run') return;
    const speed = Math.max(65, 125 - score * 4);
    const id = setInterval(() => {
      const g = game.current;
      if (!g || g.state !== 'run') return;
      const next = g.queue.shift();
      if (next) g.dir = next;
      const head = { x: g.snake[0].x + g.dir.x, y: g.snake[0].y + g.dir.y };
      const eats = head.x === g.food.x && head.y === g.food.y;
      const body = eats ? g.snake : g.snake.slice(0, -1);
      const hitWall = head.x < 0 || head.y < 0 || head.x >= g.cols || head.y >= g.rows;
      if (hitWall || body.some((p) => p.x === head.x && p.y === head.y)) {
        g.state = 'dead';
        redraw();
        setTimeout(() => exit(true), 1200);
        return;
      }
      g.snake = [head, ...body];
      if (eats) {
        g.score += 1;
        g.eaten = FOODS[g.foodIdx][1];
        g.food = placeFood(g);
        g.foodIdx = (g.foodIdx + 1 + Math.floor(Math.random() * (FOODS.length - 1))) % FOODS.length;
      }
      redraw();
    }, speed);
    return () => clearInterval(id);
  }, [state, score, exit]);

  /* toque: deslizar vira, tocar pausa */
  const onTouchStart = (e: TouchEvent) => {
    const t = e.touches[0];
    touch.current = { x: t.clientX, y: t.clientY };
  };
  const onTouchEnd = (e: TouchEvent) => {
    const start = touch.current;
    touch.current = null;
    if (!start) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return togglePause();
    turn(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? RIGHT : LEFT) : dy > 0 ? DOWN : UP);
  };

  /* desenho: cada célula tem 2 caracteres, para ficar quase quadrada */
  const g = game.current;
  const rows: JSX.Element[] = [];
  if (g) {
    const cells = new Map<string, 'h' | 'b'>();
    g.snake.forEach((p, i) => cells.set(`${p.x},${p.y}`, i === 0 ? 'h' : 'b'));
    for (let y = 0; y < g.rows; y++) {
      const spans: JSX.Element[] = [];
      let run = '';
      let runCls = styles.cellEmpty;
      const flush = (k: string) => {
        if (run) spans.push(<span key={k} className={runCls}>{run}</span>);
        run = '';
      };
      for (let x = 0; x < g.cols; x++) {
        const kind = cells.get(`${x},${y}`);
        const isFood = g.food.x === x && g.food.y === y;
        const cls = isFood
          ? styles.cellFood
          : kind === 'h'
            ? g.state === 'dead' ? styles.cellDead : styles.cellHead
            : kind === 'b' ? styles.cellBody : styles.cellEmpty;
        const text = isFood ? FOODS[g.foodIdx][0] : kind === 'h' && g.state === 'dead' ? 'XX' : kind ? '██' : ' ·';
        if (cls !== runCls) { flush(`${y}-${x}`); runCls = cls; }
        run += text;
      }
      flush(`${y}-end`);
      rows.push(<div key={y}>{spans}</div>);
    }
  }

  const status =
    !g ? '' :
    g.state === 'ready' ? (pt ? 'Use as setas, WASD ou deslize para começar' : 'Use arrows, WASD or swipe to start') :
    g.state === 'pause' ? (pt ? 'Pausado · Espaço ou toque continua' : 'Paused · Space or tap resumes') :
    g.state === 'dead' ? 'Segmentation fault' :
    g.eaten ? `+ ${g.eaten}` : (pt ? `Coma a stack. ${SNAKE_GOAL} pontos liberam um segredo.` : `Eat the stack. ${SNAKE_GOAL} points unlock a secret.`);

  return (
    <div
      ref={areaRef}
      className={styles.game}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
      role="application"
      aria-label={pt ? 'Jogo snake. Setas movem, Esc sai.' : 'Snake game. Arrows move, Esc quits.'}
    >
      <div className={styles.gameHud}>
        <span>
          <span className={styles.accent}>snake</span>
          <span className={styles.muted}>{pt ? ' · pontos ' : ' · score '}</span>
          <span className={styles.bright}>{g?.score ?? 0}</span>
          <span className={styles.muted}>{pt ? ' · recorde ' : ' · best '}</span>
          <span className={styles.bright}>{Math.max(best, g?.score ?? 0)}</span>
        </span>
        <button type="button" className={styles.gameQuit} onClick={() => exit(false)}>
          <span className={styles.keyHint}>{pt ? 'Esc sai' : 'Esc quits'}</span>
          <span className={styles.touchHint}>{pt ? 'Sair' : 'Quit'}</span>
        </button>
      </div>
      <div ref={boardRef} className={styles.board}>
        <span ref={probeRef} className={styles.probe} aria-hidden="true">██</span>
        <div className={styles.grid} aria-hidden="true">{rows}</div>
      </div>
      <div className={`${styles.gameStatus} ${g?.state === 'dead' ? styles.error : g?.eaten && g.state === 'run' ? styles.ok : styles.muted}`} aria-live="polite">
        {status}
      </div>
    </div>
  );
}
