type Pair = [string, string];
type Assets = { icon: string; touch: string; share: string; svgIcon?: string };
const origin = 'https://ligamahasiswa.pages.dev';
const brand = 'Liga Mahasiswa Malaysia';
const home: Pair = [
  'Gerakan mahasiswa nonpartisan untuk keadilan sosial, intelektualisme dan autonomi mahasiswa. Kenali Liga, kampus dan cara menyertai.',
  'A nonpartisan student movement for social justice, intellectualism and student autonomy. Explore Liga, its campuses and how to join.',
];
const pages: Record<string, { title: Pair; description: Pair }> = {
  '/': { title: [brand, brand], description: home },
  '/utama/': { title: ['Utama | Liga Mahasiswa', 'Home | Liga Mahasiswa'], description: home },
  '/sejarah/': { title: ['Sejarah | Liga Mahasiswa', 'History | Liga Mahasiswa'], description: ['Asal usul, penubuhan dan perjalanan Liga Mahasiswa Malaysia, dari kampus ke gerakan nasional.', 'The origins, founding and journey of Liga Mahasiswa Malaysia, from campus to a national movement.'] },
  '/kampus/': { title: ['Kampus | Liga Mahasiswa', 'Campuses | Liga Mahasiswa'], description: ['Kenali Liga kampus, teras perjuangan, slogan dan saluran hubungan gerakan mahasiswa.', 'Explore Liga campuses, their principles, slogans and student movement contact channels.'] },
  '/jawatankuasa/': { title: ['Jawatankuasa | Liga Mahasiswa', 'Committee | Liga Mahasiswa'], description: ['Kenali jawatankuasa kebangsaan dan kampus yang menggerakkan Liga Mahasiswa Malaysia.', 'Meet the national and campus committees behind Liga Mahasiswa Malaysia.'] },
  '/daftar/': { title: ['Daftar | Liga Mahasiswa', 'Join | Liga Mahasiswa'], description: ['Sertai Liga Mahasiswa Malaysia melalui pendaftaran dan pengesahan emel. Baca maklumat privasi sebelum mendaftar.', 'Join Liga Mahasiswa Malaysia through registration and email verification. Read the privacy information before registering.'] },
  '/ahli/': { title: ['Ahli | Liga Mahasiswa', 'Members | Liga Mahasiswa'], description: ['Cari kad ahli Liga Mahasiswa menggunakan nama atau Liga ID yang tepat.', 'Find Liga Mahasiswa member cards using a name or exact Liga ID.'] },
  '/sahkan/': { title: ['Pengesahan emel | Liga Mahasiswa', 'Email verification | Liga Mahasiswa'], description: ['Sahkan alamat emel untuk pendaftaran Liga Mahasiswa Malaysia.', 'Verify your email address for Liga Mahasiswa Malaysia registration.'] },
  '/privacy-policy/': { title: ['Dasar Privasi | Liga Mahasiswa', 'Privacy Policy | Liga Mahasiswa'], description: ['Ketahui cara Liga mengumpul, menggunakan dan memaparkan data, serta pilihan dan hak privasi anda.', 'Learn how Liga collects, uses and displays data, and understand your privacy choices and rights.'] },
  '/terms-and-conditions/': { title: ['Terma dan Syarat | Liga Mahasiswa', 'Terms and Conditions | Liga Mahasiswa'], description: ['Terma penggunaan laman Liga, pendaftaran, kad ahli, direktori dan kandungan pihak ketiga.', 'Terms for using the Liga website, registration, member cards, directory and third-party content.'] },
  '/design-system.html': { title: ['Sistem Reka Bentuk | Liga Mahasiswa', 'Design System | Liga Mahasiswa'], description: ['Panduan identiti, tipografi, warna, komponen dan interaksi laman Liga Mahasiswa.', 'Identity, typography, colour, component and interaction guidelines for the Liga Mahasiswa website.'] },
};
const escape = (text: string): string => text.replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]!);

export function siteMetadata(html: string, path: string, assets: Assets): string {
  let route = path.split(/[?#]/)[0].replace(/index\.html$/, '');
  if (route === '/borang/') route = '/daftar/';
  const page = pages[route] || pages['/'];
  const canonical = escape(origin + route);
  let result = html.replace(/<!-- LIGA_META -->[\s\S]*?<!-- \/LIGA_META -->\n?/g, '')
    .replace(/<title>[^<]*<\/title>/i, `<title>${escape(page.title[0])}</title>`)
    .replace(/<meta\b[^>]*(?:name=["'](?:description|twitter:[^"']+)["']|property=["']og:[^"']+["'])[^>]*>/gi, '')
    .replace(/<link\b[^>]*rel=["'](?:icon|shortcut icon|apple-touch-icon|canonical)["'][^>]*>/gi, '');
  const paired = (attribute: string, key: string, values: Pair): string => `<meta ${attribute}="${key}" content="${escape(values[0])}" data-my="${escape(values[0])}" data-en="${escape(values[1])}" />`;
  const tags = [
    `<link rel="icon" type="image/png" sizes="96x96" href="${assets.icon}" />`,
    ...(assets.svgIcon ? [`<link rel="icon" type="image/svg+xml" sizes="any" href="${assets.svgIcon}" />`] : []),
    `<link rel="apple-touch-icon" sizes="180x180" href="${assets.touch}" />`,
    `<link rel="canonical" href="${canonical}" />`,
    paired('name', 'description', page.description),
    `<meta property="og:site_name" content="${brand}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:locale" content="ms_MY" />`,
    `<meta property="og:url" content="${canonical}" />`,
    paired('property', 'og:title', page.title),
    paired('property', 'og:description', page.description),
    `<meta property="og:image" content="${origin}${assets.share}" />`,
    `<meta property="og:image:width" content="1200" /><meta property="og:image:height" content="630" />`,
    `<meta property="og:image:alt" content="Logo Liga Mahasiswa Malaysia" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    paired('name', 'twitter:title', page.title),
    paired('name', 'twitter:description', page.description),
    `<meta name="twitter:image" content="${origin}${assets.share}" />`,
    `<meta name="twitter:image:alt" content="Logo Liga Mahasiswa Malaysia" />`,
  ].join('\n');
  result = result.replace(/<\/head>/i, `<!-- LIGA_META -->${tags}<!-- /LIGA_META -->\n</head>`);
  return result;
}
