import { branches, type Branch, type CommitteeMember } from './committee-data';
import { backgroundFor } from './backgrounds';
import { directoryLogo } from './directory-logos';

const campuses: Record<string, { name: string; photo: string; position: string }> = {
  um: { name: 'Universiti Malaya', photo: 'hero', position: '50% 40%' },
  usm: { name: 'Universiti Sains Malaysia', photo: 'sekretariat', position: '50% 45%' },
  utm: { name: 'Universiti Teknologi Malaysia', photo: 'solidariti', position: '50% 45%' },
  unisza: { name: 'Universiti Sultan Zainal Abidin', photo: 'himpunan', position: '50% 45%' },
  sparc: { name: 'Universiti Teknikal Malaysia Melaka', photo: 'sekretariat', position: '65% 45%' },
};
const escape = (value: string): string => value.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const pair = (my: string, en: string): string => `translate="no" data-title-my="${escape(my)}" data-title-en="${escape(en)}"`;

export function chapterMarkup(chapter: Branch, gallery: (members: CommitteeMember[]) => string): string {
  const campus = campuses[chapter.id];
  if (!campus) {
    // New Drive folders receive a simple page using existing components only.
    // No campus, contacts, logos or chapter-specific claims are invented.
    return `<div class="chapter-landing"><section class="chapter-hero section-wrap" aria-labelledby="chapter-title"><a class="control-link chapter-back" href="/kampus/">Kembali ke Kampus</a><h1 id="chapter-title" class="chapter-title" translate="no">${escape(chapter.name)}</h1></section><section class="chapter-team section-wrap" aria-labelledby="chapter-team-title"><div class="chapter-section-heading"><h2 id="chapter-team-title">Jawatankuasa</h2></div>${gallery(chapter.members)}</section></div>`;
  }
  const socialLink = chapter.instagram ? `<a class="control-link" href="https://www.instagram.com/${escape(chapter.instagram)}/" target="_blank" rel="noopener noreferrer">@${escape(chapter.instagram)}</a>` : '';
  const register = `/daftar/?kampus=${chapter.id}`;
  const short = chapter.id === 'sparc' ? 'UTeM' : chapter.shortName.replace(/^Liga Mahasiswa\s+/i, '');
  const headingName = chapter.name.endsWith(short) ? `${escape(chapter.name.slice(0, -short.length))}<em>${escape(short)}</em>` : escape(chapter.name);
  const logo = directoryLogo(chapter.logos, 'dark', chapter.logo);
  const mark = logo ? `<img src="${escape(logo)}" alt="${escape(chapter.name)}" width="140" height="140">` : `<span translate="no">${escape(short)}</span>`;
  const markup = `<div class="chapter-landing">
    <section class="chapter-hero section-wrap" aria-labelledby="chapter-title">
      <a class="control-link chapter-back" href="/kampus/">Kembali ke Kampus</a>
      <div class="chapter-hero-grid"><div class="chapter-hero-copy">
        <h1 id="chapter-title" class="chapter-title" translate="no">${headingName}.</h1>
        <p class="chapter-campus" translate="no">${campus.name}</p>
        <p class="chapter-introduction">Satu gerakan, merentasi kampus.</p>
        <div class="chapter-actions"><a class="control-button control-primary" href="${register}">Daftar ahli</a>${socialLink}</div>
      </div><figure class="chapter-hero-figure"><div class="chapter-photo"><img src="${backgroundFor(campus.photo)}" alt="Arkib gerakan Liga" width="1400" height="1000" style="object-position:${campus.position}" fetchpriority="high"><div class="chapter-mark">${mark}</div></div><figcaption>Daripada arkib gerakan Liga.</figcaption></figure></div>
      <nav class="chapter-local-nav" aria-label="Navigasi kampus"><a href="#tentang">Tentang kampus</a><a href="#prinsip">Teras perjuangan</a><a href="#penggerak">Jawatankuasa</a><a href="#hubungi">Hubungi</a></nav>
    </section>
    <section class="chapter-about section-wrap" id="tentang" aria-labelledby="chapter-about-title">
      <h2 id="chapter-about-title" ${pair('Gerakan bermula di <em>kampus.</em>', 'A movement begins on <em>campus.</em>')}>Gerakan bermula di <em>kampus.</em></h2>
      <div><p class="chapter-lead" ${pair(`${escape(chapter.name)} merupakan sebahagian daripada jaringan Liga Mahasiswa di ${campus.name}.`, `${escape(chapter.name)} is part of the Liga Mahasiswa network at ${campus.name}.`)}>${escape(chapter.name)} merupakan sebahagian daripada jaringan Liga Mahasiswa di ${campus.name}.</p><p>Kami adalah gerakan non-partisan.</p><p>Fokus kami adalah untuk memperjuangkan keadilan sosial, membudayakan intelektualisme dan mempertahankan autonomi mahasiswa.</p></div>
    </section>
    <section class="chapter-principles section-wrap" id="prinsip" aria-labelledby="chapter-principles-title">
      <h2 id="chapter-principles-title" ${pair('Teras perjuangan <em>bersama.</em>', 'Our shared <em>principles.</em>')}>Teras perjuangan <em>bersama.</em></h2>
      <div class="chapter-principle-row"><h3>Keadilan Sosial</h3><p>Kami memperjuangkan hak asasi mahasiswa, menentang penindasan dan memastikan kebebasan mahasiswa yang saksama.</p></div>
      <div class="chapter-principle-row"><h3>Intelektualisme</h3><p>Berlandaskan intelektualisme, kami memperkasa mahasiswa, menyemarakkan wacana kritis dan mengambil pendirian tegas dalam setiap isu.</p></div>
      <div class="chapter-principle-row"><h3>Autonomi</h3><p>Kami memperjuangkan hak bersuara, pemerkasaan dan autonomi demi memartabatkan kuasa mahasiswa di dalam serta luar kampus.</p></div>
    </section>
    <section class="chapter-team section-wrap" id="penggerak" aria-labelledby="chapter-team-title"><div class="chapter-section-heading"><h2 id="chapter-team-title" ${pair('Penggerak <em>kampus.</em>', 'The campus <em>committee.</em>')}>Penggerak <em>kampus.</em></h2></div>${gallery(chapter.members)}</section>
    <section class="chapter-contact section-wrap" id="hubungi" aria-labelledby="chapter-contact-title"><div><h2 id="chapter-contact-title" ${pair(`Bergerak bersama <em>${escape(short)}.</em>`, `Move with <em>${escape(short)}.</em>`)}>Bergerak bersama <em>${escape(short)}.</em></h2>${chapter.instagram ? '<p>Ikuti perkembangan kampus dan hubungi kami di Instagram.</p>' : ''}</div><div class="chapter-contact-actions"><a class="control-button control-primary" href="${register}">Daftar ahli</a>${socialLink}</div></section>
    <nav class="chapter-network section-wrap" aria-label="Kampus lain"><p>Kampus lain</p><div>${branches.filter(branch => branch.id !== chapter.id).map(branch => `<a class="control-link" href="/kampus/${branch.id}/" translate="no">${escape(branch.shortName)}</a>`).join('')}</div></nav>
  </div>`;
  // Share verified content, but compose genuinely different chapter surfaces.
  const template = document.createElement('template');
  template.innerHTML = markup;
  const page = template.content.querySelector<HTMLElement>('.chapter-landing')!;
  if (chapter.principles) {
    const section = page.querySelector<HTMLElement>('.chapter-principles')!;
    section.querySelectorAll('.chapter-principle-row').forEach(row => row.remove());
    section.hidden = chapter.principles.length === 0;
    section.insertAdjacentHTML('beforeend', chapter.principles.map(principle => `<div class="chapter-principle-row"><h3>${escape(principle)}</h3><p hidden></p></div>`).join(''));
  }
  if (chapter.slogan) page.querySelector('.chapter-campus')?.insertAdjacentHTML('afterend', `<p class="campus-slogan" translate="no">${escape(chapter.slogan)}</p>`);
  page.dataset.layout = chapter.id;
  const grid = page.querySelector<HTMLElement>('.chapter-hero-grid')!;
  const copy = grid.querySelector<HTMLElement>('.chapter-hero-copy')!;
  const figure = grid.querySelector<HTMLElement>('.chapter-hero-figure')!;
  if (chapter.id === 'usm') {
    const cinematic = document.createElement('div');
    cinematic.className = 'chapter-cinematic';
    grid.replaceWith(cinematic);
    cinematic.append(figure, copy);
  } else if (chapter.id === 'utm') {
    const poster = document.createElement('div');
    poster.className = 'chapter-technical-poster';
    grid.replaceWith(poster);
    poster.append(copy, figure);
    page.querySelectorAll('.chapter-principle-row').forEach((row, index) => {
      const detail = document.createElement('details');
      detail.className = 'chapter-principle-disclosure';
      detail.open = index === 0;
      const summary = document.createElement('summary');
      summary.append(row.querySelector('h3')!);
      summary.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M5 12h14M12 5v14"/></svg>');
      detail.append(summary, row.querySelector('p')!);
      row.replaceWith(detail);
    });
  } else if (chapter.id === 'unisza') {
    grid.prepend(figure);
    grid.classList.add('chapter-image-first');
  } else if (chapter.id === 'sparc') {
    const poster = document.createElement('div');
    poster.className = 'chapter-student-poster';
    grid.replaceWith(poster);
    poster.append(copy.querySelector('h1')!, figure, copy);
  }
  const order = chapter.id === 'unisza' ? ['tentang', 'penggerak', 'prinsip', 'hubungi']
    : ['utm', 'sparc'].includes(chapter.id) ? ['prinsip', 'tentang', 'penggerak', 'hubungi']
    : ['tentang', 'prinsip', 'penggerak', 'hubungi'];
  const network = page.querySelector('.chapter-network')!;
  network.remove();
  const nav = page.querySelector('.chapter-local-nav')!;
  order.forEach(id => {
    page.append(page.querySelector(`#${id}`)!);
    nav.append(nav.querySelector(`a[href="#${id}"]`)!);
  });
  page.append(network);
  return template.innerHTML;
}
