import { useEffect, useState } from 'react';

/**
 * Retorna o id da seção ativa: a última cujo topo já passou de ~40% da tela.
 * Os elementos são procurados a cada cálculo porque a home é carregada sob
 * demanda e pode montar depois do menu.
 */
export function useScrollSpy(ids: string[], offset = 0.4): string {
  const [activeId, setActiveId] = useState<string>(ids[0] ?? '');

  useEffect(() => {
    if (ids.length === 0) return;
    let frame = 0;

    const update = () => {
      frame = 0;
      const line = window.innerHeight * offset;
      let current = ids[0];
      for (const id of ids) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= line) current = id;
      }
      setActiveId(current);
    };
    // no máximo um cálculo por frame
    const schedule = () => {
      frame ||= requestAnimationFrame(update);
    };

    schedule();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, [ids, offset]);

  return activeId;
}
