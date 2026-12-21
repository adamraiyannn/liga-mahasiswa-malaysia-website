import { campuses, type Campus } from './committee-data';
import { escapeHtml } from './committee-markup';
import { instagramProfile } from './member-display';
import { directoryLogo, themedLogoImages } from './directory-logos';
import { campusBackground } from './backgrounds';
import { sitePath } from './site-path';
import './campuses.css';

export function campusSections(records: Campus[]): string {
  const visible = records.filter(campus => !campus.national);
  return visible.map((campus, index) => {
    const supplied = campuses.find(record => record.id === campus.id);
    const logo = directoryLogo(supplied?.logos, 'dark', supplied?.logo);
    const social = instagramProfile(campus.instagram);
    const emblem = logo ? `<span class="campus-logo-plane" aria-hidden="true">${themedLogoImages(supplied?.logos, supplied?.logo, 'campus-presentation-logo')}</span>` : '';
    const slogan = campus.slogan.trim().replace(/^[“”"]+|[“”"]+$/g, '');
    const background = escapeHtml(sitePath(campusBackground(campus.id, index, visible.map(record => record.id))));
    return `<section class="campus-presentation${logo ? ' has-campus-logo' : ''}" id="${escapeHtml(campus.id)}" aria-labelledby="campus-${escapeHtml(campus.id)}" style="--campus-photo:url('${background}')">${emblem ? social ? `<a class="campus-emblem" href="${escapeHtml(social)}" target="_blank" rel="noopener noreferrer" aria-label="Instagram, ${escapeHtml(campus.shortName)}">${emblem}</a>` : `<div class="campus-emblem">${emblem}</div>` : ''}<div class="campus-identity"><h2 id="campus-${escapeHtml(campus.id)}" translate="no">${escapeHtml(campus.shortName)}</h2>${slogan ? `<p class="campus-slogan" translate="no">“${escapeHtml(slogan)}”</p>` : ''}${campus.principles.length ? `<div class="campus-principles"><h3>Teras Perjuangan</h3><ul>${campus.principles.map(principle => `<li>${escapeHtml(principle)}</li>`).join('')}</ul></div>` : ''}${social ? `<a class="control-link campus-social" href="${escapeHtml(social)}" target="_blank" rel="noopener noreferrer" translate="no">@${escapeHtml(campus.instagram)}</a>` : ''}</div></section>`;
  }).join('');
}

export const campusesMarkup = `<div class="route-intro"><h1 class="route-title" translate="no" data-title-my="Kampus <em>Liga.</em>" data-title-en="Liga <em>Campuses.</em>">Kampus <em>Liga.</em></h1><p>Satu gerakan, merentasi kampus.</p></div><div id="campus-presentations">${campusSections(campuses)}</div>`;

export function setupCampuses(): void {
  const container = document.querySelector<HTMLElement>('#campus-presentations');
  if (!container) return;
  const scrollToCampus = (): void => {
    let id: string;
    try { id = decodeURIComponent(location.hash.slice(1)); } catch { return; }
    const section = document.getElementById(id);
    if (section && container.contains(section)) requestAnimationFrame(() => section.scrollIntoView({ block: 'start', behavior: 'instant' }));
  };
  scrollToCampus();
  window.addEventListener('hashchange', scrollToCampus);
  let tiltFrame = 0;
  container.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse' || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const emblem = (event.target as Element).closest<HTMLElement>('.campus-emblem');
    if (!emblem) return;
    const bounds = emblem.getBoundingClientRect();
    const x = Math.max(-.5, Math.min(.5, (event.clientX - bounds.left) / bounds.width - .5));
    const y = Math.max(-.5, Math.min(.5, (event.clientY - bounds.top) / bounds.height - .5));
    cancelAnimationFrame(tiltFrame);
    tiltFrame = requestAnimationFrame(() => {
      emblem.style.setProperty('--logo-rx', `${-y * 16}deg`);
      emblem.style.setProperty('--logo-ry', `${x * 20}deg`);
    });
  });
  container.addEventListener('pointerout', event => {
    const emblem = (event.target as Element).closest<HTMLElement>('.campus-emblem');
    if (!emblem || emblem.contains(event.relatedTarget as Node | null)) return;
    cancelAnimationFrame(tiltFrame);
    emblem.style.removeProperty('--logo-rx');
    emblem.style.removeProperty('--logo-ry');
  });
  // Render the last successful sheet snapshot immediately. Refresh metadata
  // from the fast edge index without ever hiding the existing presentation.
  void fetch('/api/kampus').then(async response => {
    if (!response.ok) return;
    const data = await response.json() as { ok?: boolean; campuses?: Campus[] };
    if (!data.ok || !Array.isArray(data.campuses)) return;
    const markup = campusSections(data.campuses);
    if (markup !== container.innerHTML) { container.innerHTML = markup; scrollToCampus(); }
  }).catch(() => { /* Keep the published snapshot on connection failure. */ });
}
