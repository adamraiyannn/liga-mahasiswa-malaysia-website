import { translate, currentLanguage } from './preferences';
import { memberDisplayName, memberCategoryLabel, instagramProfile, matchesMemberQuery } from './member-display';
import { branches, campuses, nationalLogos } from './committee-data';
import { sitePath } from './site-path';
import { directoryLogo, logoSurface } from './directory-logos';
import { showMemberToast } from './member-toast';
import { copyMemberEmail } from './member-clipboard';

type Member = { id: number; name: string; branch: string; category: string; national?: boolean; campusId?: string; email?: string; instagram?: string };

const qrImages = new Map<string, Promise<string>>();
const reverseSurfaces = new Map<string, 'dark' | 'light'>();

const escapeHTML = (value: string): string => value.replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]!);

export const membersMarkup = `<div class="member-directory"><div class="route-intro"><h1 class="route-title" translate="no" data-title-my="Ahli <em>Liga.</em>" data-title-en="Liga <em>Members.</em>">Ahli <em>Liga.</em></h1><p>Kenali warga yang menggerakkan Liga.</p></div>
<form class="member-search" id="member-search" role="search"><label for="member-query">Cari nama atau Liga ID</label><div><input id="member-query" name="query" type="search" placeholder="#1, #369, Hani, Adam" autocomplete="off" maxlength="150" required /><button type="submit" class="control-button control-primary" aria-label="Cari"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></svg></button></div></form>
<p id="member-search-status" class="member-search-status" role="status">Masukkan nama atau ID untuk melihat kad ahli.</p><div class="member-results" id="member-results"></div>
<dialog class="member-card-dialog card-preview-dialog" id="member-card-dialog" aria-label="Kad ahli"><div id="member-dialog-body"></div></dialog></div>`;

const contactIcons: Record<string, string> = {
  Emel: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 6 9 7 9-7"/>',
  Instagram: '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".8" fill="currentColor" stroke="none"/>',
};

function card(member: Member, design: string, open?: () => void): HTMLElement {
  member = { ...member, email: member.email?.trim().toLowerCase(), instagram: member.instagram?.trim().toLowerCase() };
  const name = memberDisplayName(member.name);
  const element = document.createElement('article');
  element.className = `member-business-card member-card${open ? ' member-card-result' : ' member-card-modal'}`;
  element.dataset.design = design;
  element.setAttribute('aria-label', `${name}, Liga ID #${member.id}`);
  const profile = instagramProfile(member.instagram || '');
  const chapter = campuses.find(campus => campus.id === member.campusId || campus.shortName === member.branch) || branches.find(branch => branch.name === member.branch);
  if (!member.national && chapter?.id === 'sparc') element.dataset.campus = 'sparc';
  if (member.national || !chapter) member = { ...member, branch: 'Liga Mahasiswa Malaysia' };
  if (member.national || !chapter || member.branch === 'Liga Mahasiswa Malaysia') element.dataset.campus = 'national';
  const logo = member.national
    ? directoryLogo(nationalLogos, 'dark')
    : directoryLogo(chapter?.logos, 'dark', chapter?.logo) || (!chapter ? directoryLogo(nationalLogos, 'dark') : undefined);
  const reverseLogo = directoryLogo(nationalLogos, 'dark');
  const logoStage = (image: string, front: boolean): string => `<span class="member-logo-stage${front ? ' member-logo-watermark' : ' member-logo-reverse'}" aria-hidden="true"><span class="member-logo-object"><img class="${front ? 'member-branch-watermark' : 'member-national-logo'}" src="${escapeHTML(sitePath(image))}" alt="" decoding="async" /></span></span>`;
  const details = [
    { label: 'Emel', value: member.email, href: '' },
    { label: 'Instagram', value: member.instagram, href: profile },
  ].filter(detail => detail.value);
  // Separate real buttons and links: links must never be nested in a button.
  const toggle = '<button type="button" class="member-card-toggle"></button>';
  element.innerHTML = `<span class="member-card-surface"><span class="member-card-front">${toggle}${logo ? logoStage(logo, true) : ''}<span class="member-card-top"><span class="liga-wordmark">LIGA</span><span class="member-id">#${member.id}</span></span><span class="member-card-person"><span><h2 translate="no">${escapeHTML(name)}</h2><span class="member-card-category">Ahli</span><span class="member-card-affiliation" translate="no">${escapeHTML(member.branch)}</span></span></span>${details.length ? `<span class="member-contact-details">${details.map(({label,value,href})=>`<span><svg class="member-contact-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">${contactIcons[label]}</svg><span class="sr-only">${label}</span>${href ? `<a class="member-detail-value" translate="no" href="${escapeHTML(href)}"${label === 'Instagram' ? ' target="_blank" rel="noopener noreferrer"' : ''}>${escapeHTML(value!)}</a>` : `<span class="member-detail-value" translate="no">${escapeHTML(value!)}</span>`}</span>`).join('')}</span>` : ''}</span>${open ? '' : `<span class="member-card-back" aria-hidden="true" inert>${toggle}${reverseLogo ? logoStage(reverseLogo, false) : '<span class="liga-wordmark">LIGA</span>'}</span>`}</span>`;
  const front = element.querySelector<HTMLElement>('.member-card-front')!;
  const back = element.querySelector<HTMLElement>('.member-card-back');
  const reverseImage = back?.querySelector<HTMLImageElement>('.member-national-logo');
  if (back && reverseImage) {
    const updateContrast = (): void => {
      try {
        if (!reverseSurfaces.has(reverseImage.src)) {
          const canvas = document.createElement('canvas');
          canvas.width = canvas.height = 24;
          const context = canvas.getContext('2d');
          if (!context) return;
          context.drawImage(reverseImage, 0, 0, 24, 24);
          reverseSurfaces.set(reverseImage.src, logoSurface(context.getImageData(0, 0, 24, 24).data));
        }
        back.dataset.logoSurface = reverseSurfaces.get(reverseImage.src);
      } catch { /* Same-origin artwork normally permits sampling; retain the base surface if unavailable. */ }
    };
    if (reverseImage.complete && reverseImage.naturalWidth) updateContrast();
    else reverseImage.addEventListener('load', updateContrast, { once: true });
  }
  const toggles = element.querySelectorAll<HTMLButtonElement>('.member-card-toggle');
  toggles.forEach(button => {
    button.setAttribute('aria-label', `${name}, Liga ID #${member.id}`);
    if (open) button.setAttribute('aria-haspopup', 'dialog');
    else button.setAttribute('aria-pressed', 'false');
  });
  const category = element.querySelector<HTMLElement>('.member-card-category')!;
  element.querySelector<HTMLElement>('h2')!.title = name;
  element.querySelector<HTMLElement>('.member-card-affiliation')!.title = member.branch;
  element.querySelectorAll<HTMLElement>('.member-detail-value').forEach(detail => { detail.title = detail.textContent || ''; });
  if (member.email) {
    const email = element.querySelector<HTMLElement>('.member-detail-value')!;
    const copy = document.createElement('button');
    copy.type = 'button';
    copy.className = 'member-detail-value member-email-copy';
    copy.textContent = member.email;
    copy.setAttribute('translate', 'no');
    copy.title = translate('Salin alamat emel');
    email.replaceWith(copy);
    copy.addEventListener('click', async event => {
      event.stopPropagation();
      const selection = window.getSelection();
      if (selection?.anchorNode && copy.contains(selection.anchorNode)) selection.removeAllRanges();
      try {
        await copyMemberEmail(member.email!, copy);
        copy.title = translate('Alamat emel disalin.');
        showMemberToast(translate('Alamat emel disalin.'), copy);
      } catch {
        copy.title = translate('Tidak dapat menyalin alamat emel. Cuba lagi.');
        showMemberToast(copy.title, copy);
      }
    });
  }
  category.setAttribute('translate', 'no');
  category.dataset.category = member.category || 'Ahli';
  category.textContent = memberCategoryLabel(category.dataset.category, currentLanguage());
  let tiltFrame = 0;
  if (profile) {
    const link = document.createElement('a');
    link.href = profile;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.className = 'member-card-qr-link';
    const qr = document.createElement('img');
    qr.className = 'member-card-qr';
    qr.alt = `Instagram, ${member.instagram}`;
    link.append(qr);
    if (!qrImages.has(profile)) qrImages.set(profile, import('qrcode').then(({ default: QRCode }) => QRCode.toDataURL(profile, { errorCorrectionLevel: 'M', margin: 4, width: 256 })));
    void qrImages.get(profile)!.then(url => { qr.src = url; }).catch(() => { qrImages.delete(profile); link.remove(); });
    front.append(link);
  }
  const resetTilt = (): void => {
    cancelAnimationFrame(tiltFrame);
    element.style.setProperty('--card-rx', '0deg');
    element.style.setProperty('--card-ry', '0deg');
  };
  element.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse' || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const bounds = element.getBoundingClientRect();
    const x = Math.max(-.5, Math.min(.5, (event.clientX - bounds.left) / bounds.width - .5));
    const y = Math.max(-.5, Math.min(.5, (event.clientY - bounds.top) / bounds.height - .5));
    cancelAnimationFrame(tiltFrame);
    tiltFrame = requestAnimationFrame(() => {
      element.style.setProperty('--card-rx', `${-y * 8}deg`);
      element.style.setProperty('--card-ry', `${x * 10}deg`);
    });
  });
  element.addEventListener('pointerleave', resetTilt);
  element.addEventListener('focusout', resetTilt);
  element.addEventListener('click', event => {
    if ((event.target as Element).closest('a, .member-email-copy')) return;
    if (open) { open(); return; }
    const flipped = element.classList.toggle('is-flipped');
    front.setAttribute('aria-hidden', String(flipped));
    back!.setAttribute('aria-hidden', String(!flipped));
    front.inert = flipped;
    back!.inert = !flipped;
    toggles.forEach(button => {
      button.setAttribute('aria-pressed', String(flipped));
      button.setAttribute('aria-label', `${name}, Liga ID #${member.id}. ${translate(flipped ? 'Lihat butiran kad' : 'Lihat belakang kad')}`);
    });
    (flipped ? back : front)!.querySelector<HTMLButtonElement>('button')!.focus({ preventScroll: true });
  });
  return element;
}

export function setupMembers(): void {
  const form = document.querySelector<HTMLFormElement>('#member-search');
  if (!form) return;
  const input = form.querySelector<HTMLInputElement>('#member-query')!;
  const results = document.querySelector<HTMLElement>('#member-results')!;
  const status = document.querySelector<HTMLElement>('#member-search-status')!;
  const dialog = document.querySelector<HTMLDialogElement>('#member-card-dialog')!;
  const dialogBody = document.querySelector<HTMLElement>('#member-dialog-body')!;
  const fitNames = (): void => {
    document.querySelectorAll<HTMLElement>('.member-card-person h2').forEach(heading => {
      if (!heading.clientWidth) return;
      heading.style.removeProperty('font-size');
      let size = parseFloat(getComputedStyle(heading).fontSize);
      for (let pass = 0; pass < 3 && heading.scrollWidth > heading.clientWidth; pass++) {
        size *= heading.clientWidth / heading.scrollWidth * .995;
        heading.style.fontSize = `${size}px`;
      }
    });
  };
  const nameObserver = new ResizeObserver(fitNames);
  nameObserver.observe(results);
  nameObserver.observe(dialogBody);
  window.addEventListener('resize', fitNames);
  void document.fonts.ready.then(fitNames);
  window.addEventListener('pagehide', () => { nameObserver.disconnect(); window.removeEventListener('resize', fitNames); }, { once: true });
  window.addEventListener('liga:preferences', () => {
    document.querySelectorAll<HTMLElement>('.member-card-category').forEach(element => { element.textContent = memberCategoryLabel(element.dataset.category || 'Ahli', currentLanguage()); });
  });
  const open = (member: Member): void => {
    dialogBody.replaceChildren(card(member, 'light'));
    dialog.setAttribute('aria-label', `${memberDisplayName(member.name)}, Liga ID #${member.id}`);
    dialog.showModal();
    fitNames();
  };
  dialog.addEventListener('click', event => {
    const target = event.target as Element;
    if (!target.closest('.member-card')) dialog.close();
  });
  let request = 0;
  const cache = new Map<string, { at: number; members: Member[] }>();
  const pending = new Map<string, Promise<Member[]>>();
  const controllers = new Set<AbortController>();
  let blockedUntil = 0;
  const numeric = (query: string): boolean => /^#?\d+$/.test(query);
  const normalize = (query: string): string => numeric(query) ? `#${Number(query.replace('#', ''))}` : query.trim().toLocaleLowerCase('ms-MY');
  // Results are capped: a broader response is not a complete searchable index.
  const canNarrow = (query: string, source: string): boolean => query === source;
  const load = (query: string): Promise<Member[]> => {
    if (Date.now() < blockedUntil) return Promise.reject(new Error('limited'));
    for (const [source, saved] of cache) {
      if (Date.now() - saved.at < 30_000 && canNarrow(query, source)) return Promise.resolve(saved.members.filter(member => matchesMemberQuery(member, query)));
    }
    for (const [source, promise] of pending) {
      if (canNarrow(query, source)) return promise.then(members => members.filter(member => matchesMemberQuery(member, query)));
    }
    const controller = new AbortController();
    controllers.add(controller);
    const promise = (async () => {
      const response = await fetch(`/api/ahli?q=${encodeURIComponent(query)}`, { signal: controller.signal });
      if (response.status === 429) {
        blockedUntil = Date.now() + Math.min(3600, Math.max(1, Number(response.headers.get('Retry-After')) || 60)) * 1000;
        throw new Error('limited');
      }
      const data = await response.json() as { ok: boolean; members?: Member[] };
      if (!response.ok || !data.ok || !Array.isArray(data.members)) throw new Error('Search failed');
      if (cache.size >= 20) cache.delete(cache.keys().next().value!);
      cache.set(query, { at: Date.now(), members: data.members });
      return data.members;
    })().finally(() => { pending.delete(query); controllers.delete(controller); });
    pending.set(query, promise);
    return promise;
  };
  window.addEventListener('pagehide', () => controllers.forEach(controller => controller.abort()), { once: true });
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const current = ++request;
    const query = normalize(input.value.trim());
    results.replaceChildren();
    if (!query) { status.textContent = translate('Masukkan nama atau Liga ID.'); return; }
    if (!numeric(query) && query.replace(/\s/g, '').length < 3) { status.textContent = translate('Masukkan sekurang-kurangnya 3 huruf atau Liga ID tepat.'); return; }
    status.textContent = translate('Mencari ahli...');
    results.setAttribute('aria-busy', 'true');
    try {
       const matches = (await load(query)).slice(0, 6);
      if (current !== request) return;
      status.textContent = translate(matches.length ? `${matches.length} kad ahli ditemui.` : 'Tiada padanan ditemui. Cuba nama atau Liga ID lain.');
       if (matches.length === 6) status.textContent += ' ' + translate('Maksimum 6 kad. Gunakan nama lebih khusus.');
      results.append(...matches.map(member => card(member, 'light', () => open(member))));
      fitNames();
    } catch (error) {
      if (current === request) status.textContent = translate(error instanceof Error && error.message === 'limited' ? 'Had carian dicapai. Sila cuba lagi kemudian.' : 'Carian tidak tersedia. Sila cuba lagi.');
    } finally {
      if (current === request) results.removeAttribute('aria-busy');
    }
  });
  input.addEventListener('input', () => {
    ++request;
    results.removeAttribute('aria-busy');
    if (!input.value) { results.replaceChildren(); status.textContent = translate('Masukkan nama atau ID untuk melihat kad ahli.'); }
    // Search only on explicit submission, never every keystroke.
  });
  const linkedId = new URLSearchParams(location.search).get('id');
  if (linkedId && /^\d+$/.test(linkedId)) {
    input.value = `#${linkedId}`;
    form.requestSubmit();
  }
}
