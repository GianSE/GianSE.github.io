import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import type { Project } from '@/types/content';
import { scaleIn } from '@/animations/variants';
import { Tag } from '@/components/Tag/Tag';
import styles from './ProjectCard.module.css';

interface ProjectCardProps { project: Project; }

/** Poucas tecnologias para caber numa linha; a lista completa fica na página do projeto. */
const MAX_TAGS = 2;

export function ProjectCard({ project }: ProjectCardProps) {
  const { slug, title, description, summary, technologies, cover } = project;

  return (
    <motion.article
      className={styles.card}
      variants={scaleIn}
      whileHover={{ y: -4 }}
      transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
    >
      <div className={styles.cover}>
        {cover ? (
          <img src={cover} alt="" className={styles.img} loading="lazy" decoding="async" />
        ) : (
          <div className={styles.coverFallback} aria-hidden="true">
            <span className={styles.coverInitial}>{title[0]}</span>
          </div>
        )}
      </div>

      <div className={styles.body}>
        {/* O link do título cobre o card inteiro (::after): clicar em qualquer lugar abre os detalhes. */}
        <h3 className={styles.title}>
          <Link to={`/projetos/${slug}`} className={styles.stretched}>{title}</Link>
        </h3>

        <p className={styles.description}>{summary ?? description}</p>

        <div className={styles.tags}>
          {technologies.slice(0, MAX_TAGS).map((tech) => <Tag key={tech}>{tech}</Tag>)}
        </div>
      </div>
    </motion.article>
  );
}
