import { useState } from 'react';
import { SITE } from '@/data/site';
import { useLocale } from '@/hooks/useLocale';
import { STRINGS } from '@/i18n/strings';
import { Icon } from '@/components/Icon/Icon';
import styles from './Contact.module.css';

/**
 * Mensagem escrita no site. "Enviar" manda por e-mail sem sair da página (via
 * Web3Forms); o botão Gmail abre o rascunho pronto.
 * O LinkedIn não aceita texto vindo de fora, então copiamos e abrimos o perfil.
 */
export function MessageForm() {
  const { locale } = useLocale();
  const t = STRINGS[locale].contact;
  const [name, setName] = useState('');
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState('');
  const [email, setEmail] = useState('');
  const [sending, setSending] = useState(false);
  const [trap, setTrap] = useState(''); // campo escondido: só robô preenche
  const [sentTo, setSentTo] = useState(''); // preenchido = envio confirmado
  const direct = Boolean(SITE.web3formsKey);

  const body = [message.trim(), name.trim() && `${t.from} ${name.trim()}.`].filter(Boolean).join('\n\n');
  const subject = name.trim() ? `${t.subject}: ${name.trim()}` : t.subject;
  const q = encodeURIComponent;

  const open = (url: string) => window.open(url, '_blank', 'noopener,noreferrer');

  const send = (action: () => void) => {
    if (!message.trim()) {
      setStatus(t.needMessage);
      return;
    }
    setStatus('');
    action();
  };

  const linkedin = () => {
    // sem await antes de abrir: senão o navegador bloqueia a nova aba
    navigator.clipboard?.writeText(body).then(() => setStatus(t.linkedinCopy), () => {});
    open(SITE.linkedinUrl);
  };

  const sendDirect = async () => {
    if (sending || trap) return;
    if (!message.trim()) return setStatus(t.needMessage);
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setStatus(t.needEmail);
    setSending(true);
    setStatus(t.sending);
    try {
      const res = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: { 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify({
          access_key: SITE.web3formsKey,
          subject,
          name: name.trim() || email.trim(),
          email: email.trim(),
          message: message.trim(),
        }),
      });
      const data = (await res.json()) as { success?: boolean };
      if (!data.success) throw new Error('envio recusado');
      setMessage('');
      setStatus('');
      setSentTo(email.trim());
    } catch {
      setStatus(t.sendError);
    } finally {
      setSending(false);
    }
  };

  if (sentTo) {
    return (
      <div className={styles.success} role="status" ref={(el) => el?.scrollIntoView({ block: 'center', behavior: 'smooth' })}>
        <svg className={styles.check} viewBox="0 0 52 52" aria-hidden="true">
          <circle cx="26" cy="26" r="24" />
          <path d="M15 27l8 8 15-17" />
        </svg>
        <strong>{t.sent}</strong>
        <p>{t.sentDetail} {sentTo}</p>
        <button type="button" className={styles.sendBtn} onClick={() => setSentTo('')}>{t.sendAnother}</button>
      </div>
    );
  }

  return (
    <form className={styles.form} onSubmit={(e) => { e.preventDefault(); if (direct) void sendDirect(); }}>
      <label className={styles.field}>
        {t.nameLabel}
        <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" maxLength={80} />
      </label>
      {direct && (
        <label className={styles.field}>
          {t.emailLabel}
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" maxLength={120} />
        </label>
      )}
      <label className={styles.field}>
        {t.messageLabel}
        <textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder={t.messagePlaceholder}
          rows={4}
          maxLength={1500}
        />
      </label>

      {direct && (
        <>
          <input type="text" value={trap} onChange={(e) => setTrap(e.target.value)} tabIndex={-1} autoComplete="off" aria-hidden="true" style={{ display: 'none' }} />
          <button type="submit" className={`${styles.sendBtn} ${styles.primary}`} disabled={sending}>
            <Icon name="mail" size={16} /> {t.sendNow}
          </button>
        </>
      )}

      <span className={styles.sendLabel}>{direct ? t.orSendWith : t.sendWith}</span>
      <div className={styles.send}>
        <button
          type="button"
          className={`${styles.sendBtn} ${direct ? '' : styles.primary}`}
          onClick={() => send(() => open(`https://mail.google.com/mail/?view=cm&fs=1&to=${q(SITE.email)}&su=${q(subject)}&body=${q(body)}`))}
        >
          <Icon name="mail" size={16} /> Gmail
        </button>
        <button type="button" className={styles.sendBtn} onClick={() => send(linkedin)}>
          <Icon name="linkedin" size={16} /> LinkedIn
        </button>
      </div>
      <p className={styles.status} role="status">{status}</p>
    </form>
  );
}
