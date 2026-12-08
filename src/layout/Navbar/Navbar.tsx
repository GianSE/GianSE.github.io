import { useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { NAV_LINKS, SITE } from '@/data/site';
import { useScrollSpy } from '@/hooks/useScrollSpy';
import { useScrolled } from '@/hooks/useScrolled';
import { useLocale } from '@/hooks/useLocale';
import { STRINGS } from '@/i18n/strings';
import { scrollToSection } from '@/utils/scroll';
import { ThemeToggle } from '@/components/ThemeToggle/ThemeToggle';
import { LocaleToggle } from '@/components/LocaleToggle/LocaleToggle';
import { ShareMenu } from '@/components/ShareMenu/ShareMenu';
import { Icon, type IconName } from '@/components/Icon/Icon';
import { Button } from '@/components/Button/Button';
import styles from './Navbar.module.css';

const NAV_IDS = NAV_LINKS.map((l) => l.id);

const NAV_ICONS: Record<string, IconName> = {
  hero: 'home',
  about: 'user',
  skills: 'sparkles',
  projects: 'folder',
  architectures: 'layers',
  timeline: 'clock',
  contact: 'mail',
};

export function Navbar() {
  const scrolled = useScrolled(24);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const isHome = pathname === '/';
  const isCvPage = pathname === '/curriculo';
  const activeId = useScrollSpy(isHome ? NAV_IDS : []);
  const { locale } = useLocale();
  const t = STRINGS[locale];

  const go = (id: string) => {
    if (isHome) {
      scrollToSection(id);
      history.replaceState(null, '', id === 'hero' ? '/' : `/#${id}`);
    } else {
      navigate(`/#${id}`);
      // após navegar para a home, rola até a seção
      requestAnimationFrame(() => setTimeout(() => scrollToSection(id), 80));
    }
  };

  return (
    <>
    <motion.header
      initial={{ y: -80, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
      className={['no-print', styles.header, scrolled ? styles.scrolled : ''].join(' ')}
    >
      <nav className={`container ${styles.nav}`} aria-label={t.navbar.ariaNav}>
        <button className={styles.brand} onClick={() => go('hero')} aria-label="Gian Pedro Rodrigues">
          <img src="/logo-dark.png" alt="" width={42} height={42} className={`${styles.brandMark} ${styles.onDark}`} />
          <img src="/logo-light.png" alt="" width={42} height={42} className={`${styles.brandMark} ${styles.onLight}`} />
          <span className={styles.brandName}>Gian</span>
        </button>

        {/* Desktop */}
        <ul className={styles.links} role="list">
          {NAV_LINKS.map((link) => (
            <li key={link.id}>
              <button
                className={[
                  styles.link,
                  isHome && activeId === link.id ? styles.linkActive : '',
                ].join(' ')}
                onClick={() => go(link.id)}
                aria-current={isHome && activeId === link.id ? 'true' : undefined}
              >
                {t.nav[link.id as keyof typeof t.nav]}
              </button>
            </li>
          ))}
        </ul>

        <div className={styles.actions}>
          <ShareMenu />
          <LocaleToggle />
          <ThemeToggle />
          <Button
            as="a"
            href={isCvPage ? '/' : SITE.cvUrl}
            size="sm"
            className={styles.cvBtn}
          >
            {isCvPage ? (
              t.cv.backToPortfolio
            ) : (
              <>
                <Icon name="download" size={16} />
                {t.navbar.cv}
              </>
            )}
          </Button>
        </div>
      </nav>

    </motion.header>

    {/* Celular: atalhos fixos embaixo, ao alcance do polegar. Fora do header,
        que tem transform e prenderia o position: fixed. */}
    <nav className={`no-print ${styles.bottomNav}`} aria-label={t.navbar.ariaNav}>
      {NAV_LINKS.map((link) => {
        const active = isHome && activeId === link.id;
        return (
          <button
            key={link.id}
            className={`${styles.bottomItem} ${active ? styles.bottomActive : ''}`}
            onClick={() => go(link.id)}
            aria-current={active ? 'true' : undefined}
          >
            <Icon name={NAV_ICONS[link.id]} size={20} />
            <span>{t.navShort[link.id as keyof typeof t.navShort]}</span>
          </button>
        );
      })}
    </nav>
    </>
  );
}
