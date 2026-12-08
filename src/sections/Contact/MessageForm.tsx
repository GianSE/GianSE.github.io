import { useRef, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { SITE } from '@/data/site';
import { useLocale } from '@/hooks/useLocale';
import { STRINGS } from '@/i18n/strings';
import { Icon } from '@/components/Icon/Icon';
import styles from './Contact.module.css';

const swap = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -12 },
  transition: { duration: 0.45, ease: [0.4, 0, 0.2, 1] },
} as const;

/**
 * Mensagem escrita no site e enviada por e-mail sem sair da página
 * (Google Apps Script, em scripts/contato-apps-script.gs).
 */
export function MessageForm() {
  const { locale } = useLocale();
  const t = STRINGS[locale].contact;
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [trap, setTrap] = useState(''); // campo escondido: só robô preenche
  const [status, setStatus] = useState('');
  const [sending, setSending] = useState(false);
  const [sentTo, setSentTo] = useState(''); // preenchido = envio confirmado
  const formRef = useRef<HTMLFormElement>(null);
  const [height, setHeight] = useState(0); // a confirmação ocupa a altura do formulário, sem a página pular

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (sending) return;
    if (!message.trim()) return setStatus(t.needMessage);
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setStatus(t.needEmail);
    setSending(true);
    setStatus('');
    try {
      // sem cabeçalhos: o corpo vai como text/plain e o navegador não faz
      // preflight, que o Apps Script não responde
      const res = await fetch(SITE.contactUrl, {
        method: 'POST',
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          message: message.trim(),
          lang: locale,
          trap,
        }),
      });
      const data = (await res.json()) as { success?: boolean };
      if (!data.success) throw new Error('envio recusado');
      setHeight(formRef.current?.offsetHeight ?? 0);
      setMessage('');
      setSentTo(email.trim());
    } catch {
      setStatus(t.sendError);
    } finally {
      setSending(false);
    }
  };

  return (
    <AnimatePresence mode="wait" initial={false}>
      {sentTo ? (
        <motion.div key="sent" {...swap} className={styles.success} style={{ minHeight: height }} role="status">
          <svg className={styles.check} viewBox="0 0 52 52" aria-hidden="true">
            <circle className={styles.checkRing} cx="26" cy="26" r="24" pathLength={1} />
            <path className={styles.checkMark} d="M15 27l8 8 15-17" pathLength={1} />
          </svg>
          <strong>{t.sent}</strong>
          <p>{t.sentDetail} {sentTo}</p>
          <button type="button" className={styles.sendBtn} onClick={() => setSentTo('')}>{t.sendAnother}</button>
        </motion.div>
      ) : (
        <motion.form key="form" {...swap} ref={formRef} className={styles.form} onSubmit={submit} noValidate>
          <label className={`${styles.field} ${styles.messageField}`}>
            {t.messageLabel}
            <textarea
              id="contact-message"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={t.messagePlaceholder}
              rows={4}
              maxLength={1500}
            />
          </label>
          <label className={styles.field}>
            {t.nameLabel}
            <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" maxLength={80} />
          </label>
          <label className={styles.field}>
            {t.emailLabel}
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" maxLength={120} />
          </label>
          <input type="text" value={trap} onChange={(e) => setTrap(e.target.value)} tabIndex={-1} autoComplete="off" aria-hidden="true" style={{ display: 'none' }} />
          <button type="submit" className={`${styles.sendBtn} ${styles.primary}`} disabled={sending}>
            {sending ? <span className={styles.spinner} aria-hidden="true" /> : <Icon name="mail" size={16} />}
            {sending ? t.sending : t.sendNow}
          </button>
          <p className={styles.status} role="status">{status}</p>
        </motion.form>
      )}
    </AnimatePresence>
  );
}
