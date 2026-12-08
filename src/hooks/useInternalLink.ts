import type { MouseEvent } from 'react';
import { useNavigate } from 'react-router-dom';

/**
 * Para links <a> internos: troca de página sem recarregar o site. Recarregar
 * pode trazer do cache do navegador uma versão antiga (o GitHub Pages guarda
 * cada página por 10 minutos). Ctrl/Cmd+clique continua abrindo em outra aba.
 */
export function useInternalLink() {
  const navigate = useNavigate();
  return (to: string) => ({
    href: to,
    onClick: (e: MouseEvent) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      navigate(to);
    },
  });
}
