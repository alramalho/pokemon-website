/**
 * The game's side of opening a project (./index.ts), the way ../showcase/inGame.ts does it for
 * paintings: played on its own, the game opens it over its own page; inside the Game Boy it asks
 * the page to, so the project comes out of the Game Boy's screen and fills the whole page.
 *
 *   game → page  { kind: 'project-open', module, options }  load `module` and open this
 *   page → game  { kind: 'project-ack' }                     will do (straight away)
 *   game → page  { kind: 'project-close' }                   B was pressed in the game
 *   page → game  { kind: 'project-closed' }                  it's over
 *   game → page  { kind: 'open-tab', url }                   open this site in a new tab (not here)
 *
 * While it's open the page keeps the keyboard to itself (Escape closes it).
 */
import { EMBEDDED } from '../controls';
import type { ProjectOptions } from './index';

type Shown = Omit<ProjectOptions, 'onClose'>;

export interface InGameProject { close(): void }

const MODULE_URL = import.meta.env.DEV
  ? new URL('/src/project/index.ts', location.href).href
  : new URL('project.js', location.href).href;

/**
 * Open a site in a new tab, for what isn't Alex's to show here. Inside the Game Boy the page does
 * it: it's the one that saw the key press (or tap) that lets it open a tab.
 */
export function openTab(url: string) {
  if (EMBEDDED) window.parent.postMessage({ kind: 'open-tab', url }, '*');
  else window.open(url, '_blank', 'noopener');
}

export function showProject(shown: Shown, onClose: () => void): InGameProject {
  return EMBEDDED ? onThePage(shown, onClose) : inTheGame(shown, onClose);
}

function inTheGame(shown: Shown, onClose: () => void): InGameProject {
  let project: InGameProject | undefined;
  let closing = false;
  import('./index').then(({ openProject }) => {
    project = openProject({ ...shown, onClose });
    if (closing) project.close();
  }).catch(onClose);
  return { close: () => (project ? project.close() : (closing = true)) };
}

function onThePage(shown: Shown, onClose: () => void): InGameProject {
  let answered = false;
  let fallback: InGameProject | undefined;
  const listen = (event: MessageEvent) => {
    if (event.source !== window.parent) return;
    if (event.data?.kind === 'project-ack') answered = true;
    if (event.data?.kind === 'project-closed') {
      window.removeEventListener('message', listen);
      onClose();
    }
  };
  window.addEventListener('message', listen);
  window.parent.postMessage({ kind: 'project-open', module: MODULE_URL, options: shown }, '*');
  // An older Game Boy page won't answer: open it here instead.
  setTimeout(() => {
    if (answered) return;
    window.removeEventListener('message', listen);
    fallback = inTheGame(shown, onClose);
  }, 1000);
  return {
    close() {
      if (fallback) fallback.close();
      else window.parent.postMessage({ kind: 'project-close' }, '*');
    },
  };
}
