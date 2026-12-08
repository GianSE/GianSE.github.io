import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import styles from './Terminal.module.css';

interface MatrixProps {
  label: string;
  onClose: () => void;
}

const GLYPHS = 'アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワン0123456789GIANSE<>/{}$#';

/** Chuva de caracteres em tela cheia. Sai com Esc, q ou um toque. */
export function Matrix({ label, onClose }: MatrixProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const size = 16;
    let drops: number[] = [];
    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      drops = Array.from({ length: Math.ceil(canvas.width / size) }, () => Math.floor((Math.random() * -canvas.height) / size));
      ctx.fillStyle = '#05060a';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    };
    resize();
    window.addEventListener('resize', resize);

    let frame = 0;
    let last = 0;
    const draw = (time: number) => {
      frame = requestAnimationFrame(draw);
      if (time - last < 45) return;
      last = time;
      ctx.fillStyle = 'rgba(5, 6, 10, 0.08)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.font = `${size}px 'JetBrains Mono', monospace`;
      drops.forEach((y, i) => {
        const ch = GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
        ctx.fillStyle = Math.random() > 0.96 ? '#e8fdff' : '#22d3ee';
        ctx.fillText(ch, i * size, y * size);
        drops[i] = y * size > canvas.height && Math.random() > 0.975 ? 0 : y + 1;
      });
    };
    frame = requestAnimationFrame(draw);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'q' || e.key === 'Q') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    closeRef.current?.focus({ preventScroll: true });

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', resize);
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  return createPortal(
    <div className={styles.matrix} onClick={onClose} role="dialog" aria-modal="true" aria-label="Matrix">
      <canvas ref={canvasRef} aria-hidden="true" />
      <button ref={closeRef} type="button" className={styles.matrixClose} onClick={onClose}>
        {label}
      </button>
    </div>,
    document.body,
  );
}
