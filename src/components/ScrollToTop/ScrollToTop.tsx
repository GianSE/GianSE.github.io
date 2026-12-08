import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { scrollToSection } from '@/utils/scroll';

/** Quanto tempo esperar a seção aparecer (a home é carregada sob demanda). */
const MAX_WAIT_MS = 3000;

/**
 * Em troca de rota: vai ao topo, ou, se a URL tiver âncora (/#projects),
 * espera a seção existir e rola até ela. Numa SPA o navegador não faz isso
 * sozinho, porque a seção ainda não está na página quando a URL muda.
 */
export function ScrollToTop() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (!hash) {
      window.scrollTo({ top: 0, behavior: 'auto' });
      return;
    }

    const id = decodeURIComponent(hash.slice(1));
    const start = performance.now();
    let raf = 0;

    const tryScroll = () => {
      if (document.getElementById(id)) {
        scrollToSection(id);
        return;
      }
      if (performance.now() - start < MAX_WAIT_MS) raf = requestAnimationFrame(tryScroll);
    };

    raf = requestAnimationFrame(tryScroll);
    return () => cancelAnimationFrame(raf);
  }, [pathname, hash]);

  return null;
}
