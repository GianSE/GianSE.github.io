import { useState } from 'react';
import { SITE } from '@/data/site';
import { useLocale } from '@/hooks/useLocale';
import { STRINGS } from '@/i18n/strings';
import { Icon } from '@/components/Icon/Icon';
import styles from './Contact.module.css';

/**
 * Mensagem escrita no site e enviada pelo canal que a pessoa escolher. Sem
 * servidor: abre o Gmail, o app de e-mail ou o WhatsApp com o texto pronto.
 * O LinkedIn não aceita texto vindo de fora, então copiamos e abrimos o perfil.
 */
export function MessageForm() {
  const { locale } = useLocale();
  const t = STRINGS[locale].contact;
  const [name, setName] = useState('');
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState('');

  const body = [message.trim(), name.trim() && `${t.from} ${name.trim()}.`].filter(Boolean).join('\n\n');
  const subject = name.trim() ? `${t.subject}: ${name.trim()}` : t.subject;
  const q = encodeURIComponent;
  const phone = SITE.phone.replace(/\D/g, '');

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

  return (
    <form className={styles.form} onSubmit={(e) => e.preventDefault()}>
      <label className={styles.field}>
        {t.nameLabel}
        <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" maxLength={80} />
      </label>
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

      <span className={styles.sendLabel}>{t.sendWith}</span>
      <div className={styles.send}>
        <button
          type="button"
          className={`${styles.sendBtn} ${styles.primary}`}
          onClick={() => send(() => open(`https://mail.google.com/mail/?view=cm&fs=1&to=${q(SITE.email)}&su=${q(subject)}&body=${q(body)}`))}
        >
          <Icon name="mail" size={16} /> Gmail
        </button>
        <button
          type="button"
          className={styles.sendBtn}
          onClick={() => send(() => { window.location.href = `mailto:${SITE.email}?subject=${q(subject)}&body=${q(body)}`; })}
        >
          <Icon name="mail" size={16} /> {t.mailApp}
        </button>
        <button type="button" className={styles.sendBtn} onClick={() => send(() => open(`https://wa.me/${phone}?text=${q(body)}`))}>
          <Icon name="phone" size={16} /> WhatsApp
        </button>
        <button type="button" className={styles.sendBtn} onClick={() => send(linkedin)}>
          <Icon name="linkedin" size={16} /> LinkedIn
        </button>
      </div>
      <p className={styles.status} role="status">{status}</p>
    </form>
  );
}
