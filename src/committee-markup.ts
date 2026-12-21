import type { Branch, CommitteeMember } from './committee-data';
import { sitePath } from './site-path';
import { directoryLogo, themedLogoImages } from './directory-logos';

export const escapeHtml = (value: string): string => value.replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]!);

export function committeeGallery(members: CommitteeMember[]): string {
  return members.map(member => `<button type="button" class="person-strip" data-person aria-pressed="false"><span class="portrait-cut"><img src="${escapeHtml(sitePath(member.image!))}" alt="${escapeHtml(member.name)}" width="900" height="1125" loading="lazy" /></span><span class="person-caption"><span>${escapeHtml(member.role)}</span><strong translate="no">${escapeHtml(member.name)}</strong></span></button>`).join('');
}

export function branchLogo(branch: Branch): string {
  return directoryLogo(branch.logos, 'dark', branch.logo) ? `<span class="logo-object" aria-hidden="true">${themedLogoImages(branch.logos, branch.logo, 'logo-depth', 220)}${themedLogoImages(branch.logos, branch.logo, 'logo-face', 220)}</span>` : `<span class="logo-object logo-placeholder" aria-hidden="true">${escapeHtml(branch.shortName)}</span>`;
}

export function chapterTiles(chapters: Branch[]): string {
  // Reserve one square for the directory arrow. Four or eight total squares
  // fill both the four-column desktop and two-column compact arrangements.
  const count = chapters.length >= 7 ? 7 : chapters.length >= 3 ? 3 : chapters.length >= 1 ? 1 : 0;
  return chapters.slice(0, count).map(branch => `<li><a class="branch-card" href="${sitePath(`/kampus/#${branch.id}`)}">${branchLogo(branch)}<span class="branch-name" translate="no">${escapeHtml(branch.shortName)}</span></a></li>`).join('');
}

export function directoryNotice(pending: boolean): string {
  return `<p class="directory-notice">${pending ? 'Maklumat jawatankuasa menunggu penyelarasan pertama.' : 'Tiada maklumat jawatankuasa untuk dipaparkan.'}</p>`;
}
