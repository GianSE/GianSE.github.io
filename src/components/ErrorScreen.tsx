/** Último recurso se uma página não abrir: sem pilha de erro na tela do visitante. */
export function ErrorScreen() {
  const en = localStorage.getItem('locale') === 'en';
  return (
    <div style={{ minHeight: '100vh', display: 'grid', placeContent: 'center', justifyItems: 'center', gap: 16, padding: 24, textAlign: 'center' }}>
      <p>{en ? "This page didn't load." : 'Não consegui abrir esta página.'}</p>
      <button type="button" onClick={() => window.location.reload()} style={{ padding: '10px 20px', borderRadius: 999, border: '1px solid var(--border-strong)' }}>
        {en ? 'Reload' : 'Recarregar'}
      </button>
    </div>
  );
}
