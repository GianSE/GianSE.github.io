import { useEffect, useState } from 'react';
import type { StatItem } from '@/types/content';
import { getExperiences, getProjects } from '@/services/content.service';
import { SITE } from '@/data/site';

interface HfTotals { datasets: number; downloads: number; }

// Uma única chamada por visita, compartilhada entre os componentes.
let hfRequest: Promise<HfTotals | null> | null = null;

function fetchHfTotals(): Promise<HfTotals | null> {
  hfRequest ??= fetch(`https://huggingface.co/api/datasets?author=${SITE.huggingFaceUser}&limit=1000`)
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
    .then((list: { downloads?: number }[]) => ({
      datasets: list.length,
      // a API devolve os downloads dos últimos 30 dias
      downloads: list.reduce((sum, d) => sum + (d.downloads ?? 0), 0),
    }))
    .catch(() => null);
  return hfRequest;
}

function monthsSince(yearMonth: string): number {
  const [y, m] = yearMonth.split('-').map(Number);
  const now = new Date();
  return Math.max(0, (now.getFullYear() - y) * 12 + (now.getMonth() + 1 - m));
}

/** Conta publicações a partir dos links dos projetos marcados como `type: publication`. */
function countPublications(): number {
  return getProjects().reduce((n, p) => n + (p.links?.filter((l) => l.type === 'publication').length ?? 0), 0);
}

/** Troca o `value` de cada número com `auto` pelo valor calculado (ou buscado na API). */
export function useLiveStats(stats: StatItem[]): StatItem[] {
  const [hf, setHf] = useState<HfTotals | null>(null);
  const needsHf = stats.some((s) => s.auto === 'hfDatasets' || s.auto === 'hfDownloads');

  useEffect(() => {
    if (!needsHf) return;
    let alive = true;
    fetchHfTotals().then((totals) => alive && setHf(totals));
    return () => { alive = false; };
  }, [needsHf]);

  return stats.map((s) => {
    switch (s.auto) {
      case 'months': {
        const exp = getExperiences().find((e) => e.slug === s.experience);
        return exp ? { ...s, value: monthsSince(exp.startDate) } : s;
      }
      case 'publications':
        return { ...s, value: countPublications() };
      case 'hfDatasets':
        return hf ? { ...s, value: hf.datasets } : s;
      case 'hfDownloads':
        return hf ? { ...s, value: hf.downloads } : s;
      default:
        return s;
    }
  });
}
