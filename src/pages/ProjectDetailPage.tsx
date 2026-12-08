import type { CSSProperties } from 'react';
import { Link, useParams, Navigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { marked } from 'marked';
import { useSeo } from '@/hooks/useSeo';
import { SITE } from '@/data/site';
import { useLocale } from '@/hooks/useLocale';
import { STRINGS } from '@/i18n/strings';
import { getProjectBySlug, localizeProject } from '@/services/content.service';
import { fadeInUp, staggerContainer } from '@/animations/variants';
import { Tag } from '@/components/Tag/Tag';
import { Icon } from '@/components/Icon/Icon';
import { Button } from '@/components/Button/Button';
import styles from './ProjectDetailPage.module.css';

export default function ProjectDetailPage() {
  const { slug = '' } = useParams();
  const { locale } = useLocale();
  const t = STRINGS[locale].projectDetail;
  const projectRaw = getProjectBySlug(slug);
  const project = projectRaw && localizeProject(projectRaw, locale);

  // hooks sempre antes de qualquer return
  useSeo({
    title: project?.title,
    description: project?.description,
    image: project?.preview ? `${SITE.url}/og/${slug}.jpg` : undefined,
    path: `/projetos/${slug}`,
  });

  if (!project) return <Navigate to="/404" replace />;

  const { title, category, description, technologies, highlights, preview, accent, github, demo, links = [], date, body } = project;
  const categoryLabel = STRINGS[locale].projects.categories[category] ?? category;
  // Conteúdo vem dos .md do próprio repositório (confiável), então o HTML gerado é seguro.
  const bodyHtml = marked.parse(body, { async: false });

  return (
    <motion.article
      className={styles.wrap}
      style={{ '--accent': accent ?? 'var(--brand-2)' } as CSSProperties}
      variants={staggerContainer(0.08)}
      initial="hidden"
      animate="visible"
    >
      <header className={styles.hero}>
        <div className={`container ${styles.heroContent}`}>
          <motion.div variants={fadeInUp}>
            <Link to="/#projects" className={styles.back}>
              {t.back}
            </Link>
          </motion.div>
          <motion.div variants={fadeInUp}>
            <Tag variant="accent">{categoryLabel}</Tag>
          </motion.div>
          <motion.h1 variants={fadeInUp} className={styles.title}>{title}</motion.h1>
          <motion.p variants={fadeInUp} className={styles.description}>{description}</motion.p>
          <motion.div variants={fadeInUp} className={styles.actions}>
            {demo && (
              <Button as="a" href={demo} target="_blank" rel="noopener noreferrer" size="sm">
                <Icon name="external" size={16} /> {t.demo}
              </Button>
            )}
            {github && (
              <Button as="a" href={github} target="_blank" rel="noopener noreferrer" variant="secondary" size="sm">
                <Icon name="github" size={16} /> {t.github}
              </Button>
            )}
            {links.map((l) => (
              <Button key={l.url} as="a" href={l.url} target="_blank" rel="noopener noreferrer" variant="secondary" size="sm">
                <Icon name="external" size={16} /> {l.label}
              </Button>
            ))}
          </motion.div>
        </div>
      </header>

      {preview && (
        <motion.figure variants={fadeInUp} className={`container ${styles.previewWrap}`}>
          <img src={preview} alt={title} className={styles.preview} />
        </motion.figure>
      )}

      <div className="container">
        <div className={styles.grid}>
          <motion.div
            variants={fadeInUp}
            className={styles.prose}
            dangerouslySetInnerHTML={{ __html: bodyHtml }}
          />

          <motion.aside variants={fadeInUp} className={styles.sidebar}>
            {highlights.length > 0 && (
              <div className={styles.sideSection}>
                <h2 className={styles.sideTitle}>{t.highlights}</h2>
                <ul className={styles.highlightList}>
                  {highlights.map((h) => (
                    <li key={h} className={styles.highlightItem}>
                      <span className={styles.bullet}>›</span>{h}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className={styles.sideSection}>
              <h2 className={styles.sideTitle}>{t.technologies}</h2>
              <div className={styles.tags}>
                {technologies.map((tech) => <Tag key={tech}>{tech}</Tag>)}
              </div>
            </div>

            <div className={styles.sideSection}>
              <h2 className={styles.sideTitle}>{t.date}</h2>
              <p className={styles.date}>
                {new Date(`${date.slice(0, 10)}T12:00:00`).toLocaleDateString(locale === 'en' ? 'en-US' : 'pt-BR', { year: 'numeric', month: 'long' })}
              </p>
            </div>
          </motion.aside>
        </div>
      </div>
    </motion.article>
  );
}
