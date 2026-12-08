/** Rola suavemente até a seção com o id informado, respeitando reduced-motion. */
export function scrollToSection(id: string): void {
  const el = document.getElementById(id);
  if (!el) return;
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  el.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth', block: 'start' });
}

/** Leva ao formulário de contato já com o cursor na mensagem. */
export function writeMessage(): void {
  const field = document.getElementById('contact-message');
  if (!field?.closest('form')) return scrollToSection('contact');
  // o foco precisa acontecer dentro do clique para o celular abrir o teclado
  field.focus({ preventScroll: true });
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  field.closest('label')?.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth', block: 'start' });
}
