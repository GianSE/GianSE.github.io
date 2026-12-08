import { getArchitectures } from '@/services/content.service';

/**
 * Configuração estática do site: identidade, links sociais e navegação.
 * (Conteúdo editorial vem do CMS; isto são constantes de infraestrutura.)
 */

export interface NavLink {
  /** id da seção alvo na home (scroll-spy) */
  id: string;
  label: string;
}

export interface SocialLink {
  label: string;
  href: string;
  icon: 'github' | 'linkedin' | 'academic' | 'mail' | 'cv';
}

export const SITE = {
  name: 'Gian Pedro Rodrigues',
  title: 'Engenheiro de Software e Dados',
  email: 'gianpedrodev@gmail.com',
  phone: '+55 (12) 99618-3274',
  cvUrl: '/curriculo',
  githubUrl: 'https://github.com/gianSE',
  linkedinUrl: 'https://www.linkedin.com/in/gian-pedro-rodrigues-3b6a44259/',
  lattesUrl: 'https://lattes.cnpq.br/0590592176808842',
  huggingFaceUser: 'Gianpedro',
  url: 'https://gianse.github.io',
  /**
   * App da Web do formulário de contato (scripts/contato-apps-script.gs).
   * O endereço é público de propósito. Vazio = o botão "Enviar" não aparece.
   */
  contactUrl: 'https://script.google.com/macros/s/AKfycbz9ooRaF9xbyCpM9UdD776Vfs7Z7K0w_GOOXb27rxcjHxvW_SdhE0wATDaNlupklfEiFQ/exec' as string,
} as const;

const ALL_NAV_LINKS: NavLink[] = [
  { id: 'hero', label: 'Início' },
  { id: 'about', label: 'Sobre' },
  { id: 'projects', label: 'Projetos' },
  { id: 'architectures', label: 'Arquiteturas' },
  { id: 'timeline', label: 'Timeline' },
  { id: 'skills', label: 'Competências' },
  { id: 'contact', label: 'Contato' },
];

/** Seções opcionais só entram no menu quando têm conteúdo (ex.: Arquiteturas). */
const HAS_ARCHITECTURES = getArchitectures().length > 0;

export const NAV_LINKS: NavLink[] = ALL_NAV_LINKS.filter(
  (l) => l.id !== 'architectures' || HAS_ARCHITECTURES,
);

export const SOCIAL_LINKS: SocialLink[] = [
  { label: 'GitHub', href: SITE.githubUrl, icon: 'github' },
  { label: 'LinkedIn', href: SITE.linkedinUrl, icon: 'linkedin' },
  { label: 'Lattes', href: SITE.lattesUrl, icon: 'academic' },
  { label: 'E-mail', href: `mailto:${SITE.email}`, icon: 'mail' },
];
