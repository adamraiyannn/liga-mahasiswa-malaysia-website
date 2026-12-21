import { escapeHtml } from './committee-markup';
import { allocateBackgrounds } from './backgrounds';
import { sitePath } from './site-path';
import './history.css';
import { editorialRows, originalEnglish } from './site-content';

type Pair = [string, string];
type HistorySection = { id: string; title: Pair; text: Pair };

// Sejarah extends the existing site, not the rejected standalone concepts.
// Full-opacity foreground photographs, not the site's faint background washes.
// Archive selections are illustrative until their event/date matches are confirmed.
export const authoredHistorySections: HistorySection[] = [
  {
    id: 'asas',
    title: ['Asas Penubuhan Liga', 'The Foundations of Liga'],
    text: [
      'Hakikatnya, kebanyakan gerakan mahasiswa terafiliasi, disokong, dan didanai oleh parti politik nasional. Liga Mahasiswa wujud sebagai antitesis kepada keadaan ini.',
      'In reality, most student movements are affiliated with, supported by, and funded by national political parties. Liga Mahasiswa exists as an antithesis to this situation.',
    ],
  },
  {
    id: 'pasca-2018',
    title: ['Mahasiswa Pasca-2018', 'Students After 2018'],
    text: [
      'Pasca pergolakan politik di Malaysia pada 2018 hingga 2022, dinamika gerakan mahasiswa di Semenanjung semakin lemah. Keadaan ini menyebabkan kehilangan suara mahasiswa dalam gerakan rakyat. Kebanyakan gerakan mahasiswa mula menumpukan kepada pilihan raya kampus sahaja.',
      'Following the political upheaval in Malaysia from 2018 to 2022, student movements in Peninsular Malaysia grew weaker. This diminished the student voice within popular movements. Most student movements began to focus solely on campus elections.',
    ],
  },
  {
    id: 'penubuhan',
    title: ['Penubuhan Liga Mahasiswa', 'The Founding of Liga Mahasiswa'],
    text: [
      "Liga Mahasiswa ditubuhkan pada 27 Januari 2025 di Wisma Tani, Putrajaya ketika demonstrasi petani bersama PeSAWAH yang menuntut kenaikan harga lantai padi. Pada mulanya, Liga Mahasiswa mula bertapak di Universiti Malaya dan diasaskan oleh 'Alyaah Hani dan Ahsanul Akmal.",
      "Liga Mahasiswa was founded on 27 January 2025 at Wisma Tani, Putrajaya, during a farmers' demonstration alongside PeSAWAH demanding an increase in the floor price of paddy. Liga Mahasiswa first took root at Universiti Malaya and was founded by 'Alyaah Hani and Ahsanul Akmal.",
    ],
  },
  {
    id: 'sembang-pacak',
    title: ['Sembang Pacak Pertama', 'The First Sembang Pacak'],
    text: [
      'Liga Mahasiswa dibina atas semangat intelektualisme. Menyedari bahawa kebebasan akademik di kampus tidak terjamin, Liga memulakan inisiatif Sembang Pacak yang pertama pada 17 April 2025 sebagai ruang diskusi mahasiswa. Inisiatif ini kemudiannya diperluaskan ke UniSZA dan USM. Ruang ini menjadi wadah kepada mahasiswa untuk membincangkan isu negara dan membudayakan intelektualisme dalam kalangan mahasiswa di kampus.',
      'Liga Mahasiswa is built on the spirit of intellectualism. Recognising that academic freedom on campus is not guaranteed, Liga launched the first Sembang Pacak on 17 April 2025 as a space for student discussion. The initiative later expanded to UniSZA and USM. It gives students a platform to discuss national issues and nurture a culture of intellectualism on campus.',
    ],
  },
  {
    id: 'solidariti',
    title: ['Solidariti Mahasiswa Serantau', 'Student Solidarity Across Borders'],
    text: [
      'Dengan keyakinan terhadap kuasa solidariti, Liga banyak membina jaringan bersama organisasi masyarakat sivil dan gerakan mahasiswa di seluruh negara. Liga juga mula membina kekuatan dan berkongsi idea bersama gerakan mahasiswa dari negara lain seperti Indonesia, Thailand, Myanmar, Tunisia, Ghana, Taiwan, Filipina, dan Hong Kong.',
      'Believing in the power of solidarity, Liga has built extensive connections with civil society organisations and student movements across the country. Liga has also begun building strength and sharing ideas with student movements in other countries, including Indonesia, Thailand, Myanmar, Tunisia, Ghana, Taiwan, the Philippines, and Hong Kong.',
    ],
  },
  {
    id: 'malaysia',
    title: ['Liga Mahasiswa Malaysia', 'Liga Mahasiswa Malaysia'],
    text: [
      'Liga Mahasiswa Malaysia ditubuhkan bagi menyatukan pergerakan di pelbagai kampus serta mengumpulkan solidariti, jaringan, dan sumber di seluruh negara berteraskan prinsip keadilan sosial, intelektualisme, dan autonomi mahasiswa. Usaha ini membawa gerakan mahasiswa keluar dari ruang kampus ke peringkat nasional.',
      'Liga Mahasiswa Malaysia was established to unite movements across campuses and bring together solidarity, networks, and resources throughout the country, grounded in the principles of social justice, intellectualism, and student autonomy. This effort takes the student movement beyond campus and onto the national stage.',
    ],
  },
  {
    id: 'perjuangan',
    title: ['Perjuangan Belum Selesai', 'The Struggle Continues'],
    text: [
      'Perubahan sosial tidak berlaku dalam satu garisan lurus yang tamat dalam sehari, tetapi bergerak dalam kitaran desakan dan kesabaran dari satu generasi ke generasi seterusnya. Setiap langkah digerakkan melalui usaha dan tenaga mahasiswa sendiri, maka setiap kemenangan kecil wajar dihargai sebelum melangkah ke medan seterusnya. Selagi suara rakyat dan hak mahasiswa masih perlu dipertahankan, Liga Mahasiswa akan terus berada di lapangan untuk membina perlawanan yang bebas, terbuka, dan berprinsip.',
      "Social change does not follow a straight line that ends in a single day. It moves through cycles of pressure and patience, from one generation to the next. Every step is driven by students' own efforts and energy, so every small victory deserves to be valued before moving to the next struggle. As long as the people's voice and student rights need defending, Liga Mahasiswa will remain on the ground, building a resistance that is independent, open, and principled.",
    ],
  },
];

const sheetHistory = editorialRows('/sejarah');
export const historySections: HistorySection[] = sheetHistory.length ? sheetHistory.map((row, index) => ({
  id: authoredHistorySections[index]?.id || `cerita-${index + 1}`,
  title: [row.my.TAJUK || authoredHistorySections[index]?.title[0] || 'Sejarah Liga', row.en.TAJUK || authoredHistorySections[index]?.title[1] || 'Liga History'] as Pair,
  text: [row.my.PENERANGAN, row.en.PENERANGAN] as Pair,
})) : authoredHistorySections;

function pair(copy: Pair, html = false, original = originalEnglish(copy[0])): string {
  return `translate="no"${html ? '' : ' data-copy-plain'} data-title-my="${escapeHtml(copy[0])}" data-title-en="${escapeHtml(copy[1])}" data-title-en-original="${escapeHtml(original)}"`;
}

export function historySentences(text: string): string[] {
  return text.split(/\n\s*\n|(?<=[.!?])\s+/).filter(Boolean);
}

function reading(text: string): string {
  return historySentences(text).map(sentence => `<p>${escapeHtml(sentence)}</p>`).join('\n');
}

export function historyMarkup(): string {
  // Named archive selections take priority; the shared allocator safely supplies
  // unique fallbacks if the snapshot changes. No photo is used twice on the page.
  const photos = allocateBackgrounds([
    ...historySections.map((_section, index) => ['1', '5', '8', '11', '10', '3', '9'][index] || `sejarah-photo-${index + 1}`),
    ...historySections.map(section => `sejarah-wash-${section.id}`),
  ]);
  const intro = `<div class="route-intro history-intro">
    <h1 class="route-title" ${pair(['Sejarah <em>Liga.</em>', 'Liga <em>History.</em>'], true, 'Liga <em>History.</em>')}>Sejarah <em>Liga.</em></h1>
  </div>`;
  return `<div class="history-sections">${historySections.map((section, index) => `
    <section class="history-section${index === 0 ? ' history-foundation' : index === historySections.length - 1 ? ' history-closing' : ''}" id="${section.id}" aria-labelledby="history-${section.id}" style="--history-wash:url('${escapeHtml(sitePath(photos[index + historySections.length]))}')">
      ${index === 0 ? intro : ''}
      <h2 class="${index === 0 || index === historySections.length - 1 ? 'sr-only' : 'history-title'}" id="history-${section.id}" ${pair(section.title)}>${escapeHtml(section.title[0])}</h2>
      <div class="history-layout">
        <div class="history-copy">
          <div class="history-reading" ${pair([reading(section.text[0]), reading(section.text[1])], true, reading(originalEnglish(section.text[0])))}>${reading(section.text[0])}</div>
        </div>
        <figure class="history-photo">
          <div class="history-image"><img src="${escapeHtml(sitePath(photos[index]))}" alt="" width="1400" height="1000" loading="${index === 0 ? 'eager' : 'lazy'}" ${index === 0 ? 'fetchpriority="high"' : ''} decoding="async" /></div>
        </figure>
      </div>
    </section>`).join('')}
  </div>`;
}
