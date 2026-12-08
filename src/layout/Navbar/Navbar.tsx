import { Link, useLocation, useNavigate } from 'react-router-dom';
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
import { useInternalLink } from '@/hooks/useInternalLink';
import styles from './Navbar.module.css';

const NAV_IDS = NAV_LINKS.map((l) => l.id);

/** Ícone de cada seção no menu do computador (aparece só na atual). */
const NAV_ICONS: Record<string, IconName> = {
  hero: 'home',
  about: 'user',
  projects: 'folder',
  architectures: 'layers',
  timeline: 'clock',
  skills: 'sparkles',
  contact: 'mail',
};

/**
 * Atalhos do celular: só cinco, para não apertar. As seções sem atalho
 * mantêm marcado o item anterior a elas (`covers`).
 */
const BOTTOM_ITEMS = [
  { id: 'hero', icon: 'home', covers: ['hero', 'about'] },
  { id: 'projects', icon: 'folder', covers: ['projects', 'architectures'] },
  { id: 'timeline', icon: 'clock', covers: ['timeline', 'skills'] },
  { id: 'contact', icon: 'mail', covers: ['contact'] },
  { id: 'cv', icon: 'file', covers: [] },
] as const satisfies readonly { id: string; icon: IconName; covers: readonly string[] }[];

export function Navbar() {
  const scrolled = useScrolled(24);
  const navigate = useNavigate();
  const internal = useInternalLink();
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
                <span className={styles.linkIcon} aria-hidden="true">
                  <Icon name={NAV_ICONS[link.id]} size={15} />
                </span>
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
            {...internal(isCvPage ? '/' : SITE.cvUrl)}
            size="sm"
            className={styles.cvBtn}
          >
            {isCvPage ? (
              t.cv.backToPortfolio
            ) : (
              <>
                <Icon name="file" size={16} />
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
      {BOTTOM_ITEMS.map(({ id, icon, covers }) => {
        const active =
          id === 'cv' ? isCvPage : isHome && (covers as readonly string[]).includes(activeId);
        const props = {
          className: `${styles.bottomItem} ${active ? styles.bottomActive : ''}`,
          'aria-current': active ? ('true' as const) : undefined,
        };
        const content = (
          <>
            <Icon name={icon} size={20} />
            <span>{id === 'cv' ? t.navbar.cv : t.navShort[id]}</span>
          </>
        );
        return id === 'cv' ? (
          <Link key={id} to={SITE.cvUrl} {...props}>{content}</Link>
        ) : (
          <button key={id} onClick={() => go(id)} {...props}>{content}</button>
        );
      })}
    </nav>
    </>
  );
}
