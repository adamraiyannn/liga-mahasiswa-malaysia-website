import snapshot from '../../data/committee.json';

const chapters = [
  {
    title: 'Asas Penubuhan Liga',
    label: 'Asas',
    text: 'Hakikatnya, kebanyakan gerakan mahasiswa terafiliasi, disokong, dan didanai oleh parti politik nasional. Liga Mahasiswa wujud sebagai antitesis kepada keadaan ini.',
  },
  {
    title: 'Mahasiswa Pasca-2018',
    label: '2018–2022',
    text: 'Pasca pergolakan politik di Malaysia pada 2018 hingga 2022, dinamika gerakan mahasiswa di Semenanjung semakin lemah. Keadaan ini menyebabkan kehilangan suara mahasiswa dalam gerakan rakyat. Kebanyakan gerakan mahasiswa mula menumpukan kepada pilihan raya kampus sahaja.',
  },
  {
    title: 'Penubuhan Liga Mahasiswa',
    label: '27 Januari 2025',
    text: "Liga Mahasiswa ditubuhkan pada 27 Januari 2025 di Wisma Tani, Putrajaya ketika demonstrasi petani bersama PeSAWAH yang menuntut kenaikan harga lantai padi. Pada mulanya, Liga Mahasiswa mula bertapak di Universiti Malaya dan diasaskan oleh 'Alyaah Hani dan Ahsanul Akmal.",
  },
  {
    title: 'Sembang Pacak Pertama',
    label: '17 April 2025',
    text: 'Liga Mahasiswa dibina atas semangat intelektualisme. Menyedari bahawa kebebasan akademik di kampus tidak terjamin, Liga memulakan inisiatif Sembang Pacak yang pertama pada 17 April 2025 sebagai ruang diskusi mahasiswa. Inisiatif ini kemudiannya diperluaskan ke UniSZA dan USM. Ruang ini menjadi wadah kepada mahasiswa untuk membincangkan isu negara dan membudayakan intelektualisme dalam kalangan mahasiswa di kampus.',
  },
  {
    title: 'Solidariti Mahasiswa Serantau',
    label: 'Solidariti',
    text: 'Dengan keyakinan terhadap kuasa solidariti, Liga banyak membina jaringan bersama organisasi masyarakat sivil dan gerakan mahasiswa di seluruh negara. Liga juga mula membina kekuatan dan berkongsi idea bersama gerakan mahasiswa dari negara lain seperti Indonesia, Thailand, Myanmar, Tunisia, Ghana, Taiwan, Filipina, dan Hong Kong.',
  },
  {
    title: 'Liga Mahasiswa Malaysia',
    label: 'Penyatuan',
    text: 'Liga Mahasiswa Malaysia ditubuhkan bagi menyatukan pergerakan di pelbagai kampus serta mengumpulkan solidariti, jaringan, dan sumber di seluruh negara berteraskan prinsip keadilan sosial, intelektualisme, dan autonomi mahasiswa. Usaha ini membawa gerakan mahasiswa keluar dari ruang kampus ke peringkat nasional.',
  },
  {
    title: 'Perjuangan Belum Selesai',
    label: 'Seterusnya',
    text: 'Perubahan sosial tidak berlaku dalam satu garisan lurus yang tamat dalam sehari, tetapi bergerak dalam kitaran desakan dan kesabaran dari satu generasi ke generasi seterusnya. Setiap langkah digerakkan melalui usaha dan tenaga mahasiswa sendiri, maka setiap kemenangan kecil wajar dihargai sebelum melangkah ke medan seterusnya. Selagi suara rakyat dan hak mahasiswa masih perlu dipertahankan, Liga Mahasiswa akan terus berada di lapangan untuk membina perlawanan yang bebas, terbuka, dan berprinsip.',
  },
];

const backgrounds = (snapshot as typeof snapshot & { backgrounds?: { image: string }[] }).backgrounds ?? [];
// Deliberate, stable allocations; no photo is repeated within a concept.
const image = (index: number): string => backgrounds[index]?.image ?? '';
const escape = (value: string): string => value.replace(/[&<>"']/g, character => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[character]!);
function figure(index: number, className = '', eager = false): string {
  if (!image(index)) return '';
  return `<figure class="photo ${className}">
    <img src="${escape(image(index))}" alt="Foto dokumentari daripada koleksi Liga, untuk ilustrasi konsep" loading="${eager ? 'eager' : 'lazy'}" width="1400" height="900" />
    <figcaption>Koleksi Liga · Foto ilustrasi</figcaption>
  </figure>`;
}

function article(index: number): string {
  const chapter = chapters[index];
  return `<h2>${escape(chapter.title)}</h2><p>${escape(chapter.text)}</p>`;
}

const opening = `<p class="intro-copy">Dari suara mahasiswa di kampus kepada sebuah gerakan yang bebas, terbuka, dan berprinsip.</p>`;

function timeline(): string {
  return `<section class="timeline-hero wrap">
    <div><p class="page-label">Sejarah Liga</p><h1>Sebuah gerakan.<br /><em>Sebuah pendirian.</em></h1>${opening}
    <a class="control-button control-outline" href="#asas">Telusuri sejarah</a></div>
    ${figure(0, 'hero-photo', true)}
  </section>
  <div class="timeline wrap">${chapters.slice(0, 6).map((chapter, index) => `
    <section id="${index === 0 ? 'asas' : `bab-${index + 1}`}" class="timeline-row">
      <div class="time-marker"><span>${escape(chapter.label.replace('–', ' hingga '))}</span></div>
      <div class="timeline-content">${article(index)}
      ${index === 2 ? figure(7, 'wide-photo') : index === 3 ? figure(10, 'wide-photo') : ''}</div>
    </section>`).join('')}</div>
  <section class="ending wrap" id="penutup">${article(6)}<a class="control-button control-primary" href="/daftar/">Daftar Liga</a></section>`;
}

function story(): string {
  return `<section class="story-hero">
    ${image(2) ? `<img class="wash" src="${escape(image(2))}" alt="" aria-hidden="true" />` : ''}
    <div class="wrap"><p class="page-label">Sejarah Liga</p><h1>Dari kampus.<br /><em>Ke lapangan.</em></h1>${opening}
      <a href="#cerita" class="control-button control-outline">Baca kisah kami</a>
    </div>
  </section>
  <div class="story-layout wrap" id="cerita">
    <aside class="chapter-index"><p>Tujuh bab gerakan</p><nav aria-label="Bab sejarah">${chapters.map((chapter, index) => `
      <a href="#cerita-${index + 1}"><span>${String(index + 1).padStart(2, '0')}</span>${escape(chapter.title)}</a>`).join('')}</nav></aside>
    <div class="story-chapters">${chapters.map((chapter, index) => `
      <section class="story-chapter" id="cerita-${index + 1}">
        <span class="chapter-number" aria-hidden="true">${String(index + 1).padStart(2, '0')}</span>
        ${article(index)}
        ${index === 2 ? figure(7) : index === 3 ? figure(10) : index === 4 ? figure(5) : ''}
        ${index === 6 ? '<a class="control-button control-primary" href="/daftar/">Daftar Liga</a>' : ''}
      </section>`).join('')}</div>
  </div>`;
}

function archive(): string {
  return `<section class="archive-hero wrap">
    <p class="page-label">Sejarah Liga</p>
    <h1>Catatan sebuah<br /><em>perlawanan.</em></h1>
    <div class="archive-opening"><span>Autonomi mahasiswa.<br />Sejak 27 Januari 2025.</span>${opening}</div>
    ${figure(8, 'archive-cover', true)}
  </section>
  <div class="archive-body wrap">
    <section class="archive-foundation" id="asas"><div>${article(0)}</div><div>${article(1)}</div></section>
    <section class="archive-founding"><div class="founding-date"><span>27</span><p>Januari 2025<br />Wisma Tani, Putrajaya</p></div><div>${article(2)}</div></section>
    <section class="archive-discussion">${figure(10)}<div>${article(3)}</div></section>
    <section class="archive-solidarity"><div>${article(4)}</div><p class="country-note" aria-label="Negara yang disebut dalam naratif">Indonesia. Thailand. Myanmar. Tunisia. Ghana. Taiwan. Filipina. Hong Kong.</p>${figure(5, 'solidarity-photo')}</section>
    <section class="archive-national"><h2>${escape(chapters[5].title)}</h2><p class="principles"><span>Keadilan sosial.</span><span><em>Intelektualisme.</em></span><span>Autonomi mahasiswa.</span></p><p>${escape(chapters[5].text)}</p></section>
    <section class="ending">${article(6)}<a class="control-button control-primary" href="/daftar/">Daftar Liga</a></section>
  </div>`;
}

const choice = new URLSearchParams(location.search).get('konsep') ?? '1';
const concept = ['1', '2', '3'].includes(choice) ? choice : '1';
document.body.dataset.concept = concept;
const names: Record<string, string> = { '1': 'Kronologi', '2': 'Bab Gerakan', '3': 'Arkib Editorial' };
document.title = `Sejarah Liga | ${names[concept]} | Konsep tempatan`;
document.querySelector<HTMLElement>('#main')!.innerHTML = concept === '2' ? story() : concept === '3' ? archive() : timeline();
document.querySelectorAll<HTMLAnchorElement>('.concept-nav a').forEach(link => {
  if (new URL(link.href).searchParams.get('konsep') === concept) link.setAttribute('aria-current', 'page');
});

const themeButton = document.querySelector<HTMLButtonElement>('.theme')!;
function setTheme(theme: string): void {
  document.documentElement.dataset.theme = theme;
  themeButton.textContent = theme === 'dark' ? 'Tema cerah' : 'Tema gelap';
  themeButton.setAttribute('aria-label', theme === 'dark' ? 'Tukar ke tema cerah' : 'Tukar ke tema gelap');
}
try { setTheme(sessionStorage.getItem('sejarah-theme') === 'light' ? 'light' : 'dark'); } catch { setTheme('dark'); }
themeButton.addEventListener('click', () => {
  const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  setTheme(next);
  try { sessionStorage.setItem('sejarah-theme', next); } catch { /* Preview still works without storage. */ }
});

if (concept === '2') {
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      document.querySelectorAll<HTMLAnchorElement>('.chapter-index a').forEach(link => {
        if (link.hash === `#${entry.target.id}`) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
    });
  }, { rootMargin: '-20% 0px -55% 0px' });
  document.querySelectorAll('.story-chapter').forEach(section => observer.observe(section));
}
