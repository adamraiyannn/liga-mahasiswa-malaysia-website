import { committeeGallery, directoryNotice } from './committee-markup';
import type { CommitteeMember, Branch } from './committee-data';

export type LiveCommittee = { national: CommitteeMember[]; chapters: Branch[] };
const bound = new WeakSet<HTMLElement>();

export function setupCommitteeGallery(gallery: HTMLElement, hover = false): void {
  if (bound.has(gallery)) return;
  bound.add(gallery);
  let selected: HTMLButtonElement | null = null;
  const highlight = (person: HTMLButtonElement | null): void => {
    gallery.classList.toggle('has-active', !!person);
    gallery.querySelectorAll('[data-person]').forEach(element => element.classList.toggle('is-active', element === person));
  };
  const person = (event: Event): HTMLButtonElement | null => {
    const target = event.target instanceof Element ? event.target.closest<HTMLButtonElement>('[data-person]') : null;
    return target && gallery.contains(target) ? target : null;
  };
  gallery.addEventListener('click', event => {
    const button = person(event);
    if (!button) return;
    selected = selected === button ? null : button;
    gallery.querySelectorAll('[data-person]').forEach(element => element.setAttribute('aria-pressed', String(element === selected)));
    highlight(selected);
  });
  if (hover) {
    gallery.addEventListener('pointerover', event => { if (event.pointerType === 'mouse') highlight(person(event) || selected); });
    gallery.addEventListener('pointerleave', () => highlight(selected?.isConnected ? selected : null));
    gallery.addEventListener('focusin', event => highlight(person(event)));
    gallery.addEventListener('focusout', () => highlight(selected?.isConnected ? selected : null));
  }
}

function validPeople(value: unknown): value is CommitteeMember[] {
  return Array.isArray(value) && value.length <= 500 && value.every(person =>
    person && typeof person.name === 'string' && person.name.length <= 250
    && typeof person.role === 'string' && person.role.length <= 250
    && typeof person.image === 'string' && /^\/media\/committee\/[a-f0-9]{64}\.webp$/.test(person.image));
}
export function validCommittee(value: unknown): value is LiveCommittee {
  const data = value as LiveCommittee;
  return !!data && validPeople(data.national) && Array.isArray(data.chapters) && data.chapters.length <= 250
    && new Set(data.chapters.map(branch => branch.id)).size === data.chapters.length
    && data.chapters.every(branch => branch.id !== 'kebangsaan' && /^[a-z0-9][a-z0-9-]*$/.test(branch.id)
      && typeof branch.name === 'string' && branch.name.length <= 250 && validPeople(branch.members));
}
export function refreshHomeCommittee(data: LiveCommittee): boolean {
  const gallery = document.querySelector<HTMLElement>('#committee-gallery');
  if (!gallery || gallery.contains(document.activeElement)) return false;
  const markup = data.national.length ? committeeGallery(data.national) : directoryNotice(false);
  if (gallery.dataset.liveSignature === JSON.stringify(data.national)) return false;
  gallery.innerHTML = markup;
  gallery.classList.remove('has-active');
  gallery.dataset.liveSignature = JSON.stringify(data.national);
  return true;
}

export function watchCommittee(apply: (data: LiveCommittee) => boolean, onLayout: () => void = () => {}): void {
  let pending = false;
  let timer: ReturnType<typeof setInterval> | undefined;
  let controller: AbortController | undefined;
  const load = async (): Promise<void> => {
    if (pending || document.hidden) return;
    pending = true;
    controller = new AbortController();
    try {
      const response = await fetch('/api/jawatankuasa', { cache: 'no-store', signal: AbortSignal.any([controller.signal, AbortSignal.timeout(10000)]) });
      if (!response.ok) return;
      const data: unknown = await response.json();
      if (validCommittee(data) && apply(data)) onLayout();
    } catch { /* Keep the last successfully published gallery on failure. */ }
    finally { pending = false; }
  };
  const start = (): void => {
    clearInterval(timer);
    void load();
    timer = setInterval(() => { void load(); }, 60000);
  };
  document.addEventListener('visibilitychange', () => { if (!document.hidden) void load(); });
  window.addEventListener('pagehide', () => { clearInterval(timer); controller?.abort(); });
  window.addEventListener('pageshow', event => { if (event.persisted) start(); });
  start();
}
