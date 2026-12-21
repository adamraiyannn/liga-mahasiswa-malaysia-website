import { branches, nationalCommittee, committeePending, type CommitteeMember } from './committee-data';
import { campusesMarkup, setupCampuses } from './campuses';
import { committeeGallery, directoryNotice } from './committee-markup';
import { siteMarkup, sitePath } from './site-path';
import { registrationMarkup, setupRegistration } from './registration';
import { verifyMarkup, verifyShellMarkup, setupVerify } from './verify';
import { membersMarkup, setupMembers } from './members';
import { setupPreferences } from './preferences';
import { legalMarkup } from './legal';
import { allocateBackgrounds } from './backgrounds';
import { historyMarkup } from './history';
import { pageContentMarkup } from './page-content';
import { setupCommitteeGallery, watchCommittee } from './live-committee';
import './chapters.css';

const page = document.body.dataset.page || '';
const navItems = [['utama', 'Utama'], ['sejarah', 'Sejarah'], ['jawatankuasa', 'Jawatankuasa'], ['kampus', 'Kampus'], ['daftar', 'Daftar'], ['ahli', 'Ahli']];
const escape = (value: string): string => value.replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]!);
const nav = navItems.map(([path, name]) => `<a href="/${path}/"${page === path ? ' aria-current="page"' : ''}>${name}</a>`).join('');

function gallery(members: CommitteeMember[]): string {
  return members.length ? `<div class="committee-gallery">${committeeGallery(members)}</div>` : directoryNotice(committeePending);
}

let content: string;
if (page === 'jawatankuasa') {
  const photos = allocateBackgrounds(['malaysia', ...branches.map(branch => branch.id)]);
  content = `<div class="route-intro"><h1 class="route-title" translate="no" data-title-my="Jawatankuasa <em>Liga.</em>" data-title-en="Liga <em>Committee.</em>">Jawatankuasa <em>Liga.</em></h1><p>Kenali penggerak gerakan, dari kebangsaan ke kampus.</p></div><section class="committee-section" id="kebangsaan" aria-labelledby="heading-kebangsaan" style="--committee-photo:url('${escape(sitePath(photos[0]))}')"><h2 id="heading-kebangsaan" translate="no">Liga Mahasiswa Malaysia.</h2>${gallery(nationalCommittee)}</section>${branches.map((branch, index) => `<section class="committee-section" id="${branch.id}" aria-labelledby="heading-${branch.id}" style="--committee-photo:url('${escape(sitePath(photos[index + 1]))}')"><h2 id="heading-${branch.id}" translate="no">${escape(branch.name)}.</h2>${gallery(branch.members)}</section>`).join('')}`;
} else if (page === 'sejarah') {
  content = historyMarkup();
} else if (page === 'kampus') {
  content = campusesMarkup;
} else if (page === 'daftar') {
  content = registrationMarkup;
} else if (page === 'sahkan') {
  content = verifyMarkup;
} else if (page === 'ahli') {
  content = membersMarkup;
} else {
  const privacy = page === 'privacy-policy';
  content = legalMarkup(privacy);
}
content = pageContentMarkup(content, page);

document.querySelector('#route-shell')!.innerHTML = `<a href="#route-main" class="skip-link">Langkau ke kandungan</a><header class="site-header"><a href="/utama/" class="liga-wordmark" aria-label="LIGA, mainkan intro">LIGA</a><nav class="desktop-nav" aria-label="Navigasi utama">${nav}</nav><div class="header-actions"><button class="language-toggle control-icon" type="button" id="language-toggle" aria-label="Switch to English" translate="no">MY</button><button class="theme-toggle control-icon" type="button" id="theme-toggle" aria-label="Tukar ke paparan cerah"><span aria-hidden="true">◐</span></button><button type="button" class="menu-toggle control-button control-ghost" id="menu-toggle" aria-expanded="false" aria-controls="site-menu">Menu</button></div></header><main class="route-main section-wrap" id="route-main">${content}</main><footer class="site-footer section-wrap"><a class="liga-wordmark" href="/utama/" aria-label="LIGA, mainkan intro">LIGA</a><div><span class="footer-copyright">©2026</span><a class="control-link" href="/privacy-policy/">Privacy Policy</a><a class="control-link" href="/terms-and-conditions/">Terms and Conditions</a></div></footer><dialog class="site-menu" id="site-menu" aria-labelledby="menu-heading"><div class="menu-top"><h2 id="menu-heading" class="liga-wordmark">LIGA</h2><button type="button" id="menu-close" class="control-button control-ghost">Tutup</button></div><nav aria-label="Navigasi laman">${nav}</nav></dialog>`;
document.querySelectorAll<HTMLAnchorElement>('.liga-wordmark[href="/utama/"]').forEach(link => { link.href = sitePath('/'); });
const shell = document.querySelector<HTMLElement>('#route-shell')!;
if (page === 'sahkan') {
  shell.innerHTML = verifyShellMarkup;
}
shell.innerHTML = siteMarkup(shell.innerHTML);
setupRegistration();
setupVerify();
setupMembers();
setupCampuses();
setupPreferences();

// Same slanted gallery and selection behavior for national and future branch data.
document.querySelectorAll<HTMLElement>('.committee-gallery').forEach(element => {
  setupCommitteeGallery(element);
});
if (page === 'jawatankuasa') {
  let signature = JSON.stringify({ national: nationalCommittee, chapters: branches.map(({ id, name, members }) => ({ id, name, members })) });
  watchCommittee(data => {
    const main = document.querySelector<HTMLElement>('#route-main')!;
    if (main.querySelector('.committee-section:focus-within')) return false;
    const next = JSON.stringify(data);
    if (next === signature) return false;
    const photos = allocateBackgrounds(['malaysia', ...data.chapters.map(branch => branch.id)]);
    const sections = [{ id: 'kebangsaan', name: 'Liga Mahasiswa Malaysia', members: data.national }, ...data.chapters];
    const markup = sections.map((section, index) => `<section class="committee-section" id="${section.id}" aria-labelledby="heading-${section.id}" style="--committee-photo:url('${escape(sitePath(photos[index]))}')"><h2 id="heading-${section.id}" translate="no">${escape(section.name)}.</h2>${gallery(section.members)}</section>`).join('');
    main.querySelectorAll('.committee-section').forEach(section => section.remove());
    main.insertAdjacentHTML('beforeend', markup);
    main.querySelectorAll<HTMLElement>('.committee-gallery').forEach(element => setupCommitteeGallery(element));
    signature = next;
    return true;
  });
}
if (page === 'jawatankuasa' && location.hash) {
  requestAnimationFrame(() => document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'instant' }));
}
