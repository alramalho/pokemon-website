/**
 * Alex's projects, as they can be opened from their desks in WORK (and Amigos do Chapim, from the Câmara): the site itself, live, over
 * the whole page (src/project/). The ones that are gone live on as frozen copies on
 * alexramalho.dev's own subdomains, so what's there is up to Alex.
 */
export type Project = 'jarvis' | 'gameboy' | 'hippo' | 'askpaper' | 'armin' | 'gnosis' | 'chapim';

export interface ProjectDef {
  url: string;
  label: string; // in the pill, and in the game's question: 'heyjarvis.co'
  date: string; // '' when there's none to give
  note?: string;
  /** Not Alex's to show on his own site (his employers' sites, which he didn't build): offer it in a new tab instead. */
  newTab?: boolean;
}

export const PROJECTS: Record<Project, ProjectDef> = {
  jarvis: { url: 'https://heyjarvis.alexramalho.dev', label: 'heyjarvis.co', date: '2023', note: 'archived' },
  gameboy: { url: 'https://alexramalho.dev', label: 'alexramalho.dev', date: '2026', note: 'you are here' },
  hippo: { url: 'https://www.hippoai.org', label: 'hippoai.org', date: '2023', note: 'live site' }, // Alex built it; until its copy is up
  askpaper: { url: 'https://askpaper.alexramalho.dev', label: 'askpaper.ai', date: '2023', note: 'archived' },
  armin: { url: 'https://chatarmin.com', label: 'chatarmin.com', date: '2025 – 2026', newTab: true },
  gnosis: { url: 'https://gnosispay.com', label: 'gnosispay.com', date: '2024 – 2025', newTab: true },
  // Not a project but the association Alex co-founded: it opens from the Câmara's facade.
  chapim: { url: 'https://amigosdochapim.org', label: 'amigosdochapim.org', date: '', note: 'live site' },
};
