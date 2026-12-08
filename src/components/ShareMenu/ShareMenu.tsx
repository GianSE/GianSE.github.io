import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { SITE } from '@/data/site';
import { useLocale } from '@/hooks/useLocale';
import { useInstallPrompt } from '@/hooks/useInstallPrompt';
import { STRINGS } from '@/i18n/strings';
import { Icon, type IconName } from '@/components/Icon/Icon';
import styles from './ShareMenu.module.css';

const CV_PAGE_URL = `${SITE.url}/curriculo?v=padrao`;

async function copy(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

/** Abre o menu nativo de compartilhar (celular); devolve false se não existir ou falhar. */
async function nativeShare(data: ShareData): Promise<boolean> {
  if (!navigator.share || (navigator.canShare && !navigator.canShare(data))) return false;
  try {
    await navigator.share(data);
    return true;
  } catch (err) {
    // usuário fechou o menu: não é erro, não precisa de plano B
    return (err as DOMException)?.name === 'AbortError';
  }
}

export function ShareMenu() {
  const { locale } = useLocale();
  const t = STRINGS[locale].share;
  const { canInstall, showIosHint, install } = useInstallPrompt();
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);

  const cvPdfPath = `/cv-${locale}.pdf`;
  const cvPdfUrl = `${SITE.url}${cvPdfPath}`;

  // fecha com clique fora ou Esc
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const flashCopied = (key: string) => {
    setCopied(key);
    window.setTimeout(() => setCopied((k) => (k === key ? null : k)), 2000);
  };

  const copyLink = async (key: string, url: string) => {
    if (await copy(url)) flashCopied(key);
  };

  const sharePortfolio = async () => {
    const ok = await nativeShare({ title: SITE.name, text: t.shareText, url: SITE.url });
    if (!ok) await copyLink('portfolio', SITE.url);
    else setOpen(false);
  };

  const sendCv = async () => {
    // 1) celular: manda o próprio PDF  2) manda o link do PDF  3) abre o PDF
    try {
      const blob = await fetch(cvPdfPath).then((r) => r.blob());
      const file = new File([blob], `Curriculo-Gian-Pedro-Rodrigues-${locale.toUpperCase()}.pdf`, { type: 'application/pdf' });
      if (await nativeShare({ title: t.cvText, text: t.cvText, files: [file] })) return setOpen(false);
    } catch { /* sem rede ou sem suporte a arquivo: tenta o link */ }
    if (await nativeShare({ title: t.cvText, text: t.cvText, url: cvPdfUrl })) return setOpen(false);
    window.open(cvPdfPath, '_blank', 'noopener');
  };

  const items: { key: string; icon: IconName; label: string; onClick: () => void }[] = [
    { key: 'share', icon: 'share', label: t.sharePortfolio, onClick: sharePortfolio },
    { key: 'cv', icon: 'download', label: t.sendCv, onClick: sendCv },
    { key: 'portfolio', icon: 'link', label: t.copyPortfolio, onClick: () => copyLink('portfolio', SITE.url) },
    { key: 'cvlink', icon: 'link', label: t.copyCv, onClick: () => copyLink('cvlink', CV_PAGE_URL) },
  ];
  if (canInstall) items.push({ key: 'install', icon: 'phone', label: t.install, onClick: () => { setOpen(false); install(); } });

  return (
    <div className={styles.wrap} ref={wrapRef}>
      <button
        className={styles.trigger}
        onClick={() => setOpen((v) => !v)}
        aria-label={t.button}
        aria-haspopup="menu"
        aria-expanded={open}
        title={t.button}
      >
        <Icon name="share" size={18} />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            className={styles.menu}
            role="menu"
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
          >
            {items.map((it) => {
              const done = copied === it.key;
              return (
                <button key={it.key} role="menuitem" className={styles.item} onClick={it.onClick}>
                  <Icon name={done ? 'check' : it.icon} size={16} className={done ? styles.ok : undefined} />
                  <span>{done ? t.copied : it.label}</span>
                </button>
              );
            })}
            {!canInstall && showIosHint && <p className={styles.hint}>{t.iosHint}</p>}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
