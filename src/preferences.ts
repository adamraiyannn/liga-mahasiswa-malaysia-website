import { markIntroSeen } from './visit';
import { setupCurrentYear } from './site-document';
import { setupPageTransitions } from './page-transitions';
import { setupSidebar } from './sidebar';

type Language = 'MY' | 'EN';
const translations: Record<string, string> = {
  'Masukkan sekurang-kurangnya 3 huruf atau Liga ID tepat.': 'Enter at least 3 letters or an exact Liga ID.',
  'Maksimum 5 kad. Gunakan nama lebih khusus.': 'Maximum 5 cards. Use a more specific name.',
  'Maksimum 6 kad. Gunakan nama lebih khusus.': 'Maximum 6 cards. Use a more specific name.',
  'Had carian dicapai. Sila cuba lagi kemudian.': 'Search limit reached. Please try again later.',
  'Sila setujui Terma dan Syarat serta baca Dasar Privasi.': 'Please agree to the Terms and Conditions and read the Privacy Policy.',
  'Pautan berkaitan': 'Related links',
  'Teras Perjuangan': 'Core Principles',
  'Maklumat jawatankuasa menunggu penyelarasan pertama.': 'Committee information is awaiting its first sync.',
  'Tiada maklumat jawatankuasa untuk dipaparkan.': 'There is no committee information to display.',
  'Cawangan tidak aktif.': 'Inactive chapter.',
  'Cawangan ini tidak tersedia dalam direktori semasa.': 'This chapter is not available in the current directory.',
  'Potret jawatankuasa dipaparkan daripada direktori Liga. Hantaran Instagram dipautkan kepada sumber asalnya.': 'Committee portraits are published from the Liga directory. Instagram posts link to their original sources.',
  'Buka navigasi': 'Open navigation', 'Tutup navigasi': 'Close navigation',
  'Dalam satu jaringan mahasiswa, kita berkongsi prinsip dan bergerak bersama untuk keadilan sosial, intelektualisme dan autonomi mahasiswa.': 'As one student network, we share principles and work together for social justice, intellectualism and student autonomy.',
  'Daftar ahli': 'Become a member', 'Tentang cawangan': 'About the chapter', 'Teras perjuangan': 'Core principles', 'Hubungi': 'Contact',
  'Navigasi cawangan': 'Chapter navigation', 'Arkib gerakan Liga': 'Liga movement archive', 'Daripada arkib gerakan Liga.': 'From the Liga movement archive.',
  'Maklumat jawatankuasa cawangan belum dibekalkan.': 'Chapter committee information has not been supplied yet.',
  'Ikuti perkembangan cawangan dan hubungi kami di Instagram.': 'Follow chapter updates and contact us on Instagram.',
  'Cawangan lain': 'Other chapters',
  'Berlandaskan intelektualisme, kami memperkasa mahasiswa, menyemarakkan wacana kritis dan mengambil pendirian tegas dalam setiap isu.': 'Grounded in intellectualism, we empower students, encourage critical discourse and take a clear stand on every issue.',
  'Kami memperjuangkan hak bersuara, pemerkasaan dan autonomi demi memartabatkan kuasa mahasiswa di dalam serta luar kampus.': 'We defend the right to speak, empowerment and autonomy to strengthen student voices on and beyond campus.',
  'Satin': 'Satin', 'Topografi': 'Topographic', 'Cahaya': 'Light',
  'Kad ahli': 'Member card',
  'Nyatakan organisasi atau gerakan yang anda sertai sekarang.': 'Name the organization or movement you currently belong to.',
  'Senaraikan organisasi semasa anda.': 'List your current organizations.',
  'Senaraikan pengalaman kepimpinan anda.': 'List your leadership experience.',
  'Reka bentuk kad': 'Card design', 'Klasik': 'Classic', 'Editorial': 'Editorial', 'Identiti': 'Identity',
  'Lihat belakang kad': 'View card back', 'Lihat butiran kad': 'View card details',
  'Kembali ke Cawangan': 'Back to Chapters', 'Jawatankuasa cawangan': 'Chapter committee',
  'Adakah anda ada terlibat dalam mana-mana organisasi atau gerakan?': 'Are you involved in any organization or movement?',
  'Organisasi atau gerakan yang sedang anda sertai': 'Organization or movement you currently belong to',
  'Pengalaman kepimpinan': 'Leadership experience',
  'Majlis Perwakilan Pelajar UKM': 'UKM Student Representative Council',
  'Presiden, Majlis Perundingan Pelajar Kebangsaan (MPPK) 2025/2026; Ahli, Lembaga Penasihat UKM': 'President, National Student Consultative Council (MPPK) 2025/2026; Member, UKM Advisory Board',
  'Nama penuh': 'Full name', 'Jawatan': 'Position', 'Nombor telefon': 'Phone number',
  'Belum dibekalkan': 'Not provided',
  'Contohnya #1': 'For example #1',
  'Contoh: Nur Aina binti Ahmad': 'Example: Nur Aina binti Ahmad',
  'Contoh: aina@example.com': 'Example: aina@example.com',
  'Contoh: 123456789': 'Example: 123456789',
  'Contoh: nur.aina': 'Example: nur.aina',
  'Contoh: 12, Jalan Universiti, 50603 Kuala Lumpur': 'Example: 12, Jalan Universiti, 50603 Kuala Lumpur',
  'Contoh: Universiti Kuala Lumpur': 'Example: Universiti Kuala Lumpur',
  'Contoh: Fakulti Sains Sosial': 'Example: Faculty of Social Sciences',
  'Contoh: Sarjana Muda Ekonomi': 'Example: Bachelor of Economics',
  'Contoh: Sijil Profesional': 'Example: Professional Certificate',
  'Contoh: Penyelidik': 'Example: Researcher',
  'Contoh: Saya menyelaras program sukarelawan bersama 20 mahasiswa.': 'Example: I coordinated a volunteer programme with 20 students.',
  'Contoh: Saya ingin memperjuangkan akses pendidikan yang adil.': 'Example: I want to advocate for fair access to education.',
  'Contoh: Saya boleh membantu reka bentuk dan pengurusan acara.': 'Example: I can help with design and event management.',
  'Utama': 'Home', 'Sejarah': 'History', 'Jawatankuasa': 'Committee', 'Cawangan': 'Branch', 'Daftar': 'Join', 'Ahli': 'Members',
  'Menu': 'Menu', 'Tutup': 'Close', 'Langkau ke kandungan': 'Skip to content', 'Navigasi utama': 'Main navigation', 'Navigasi laman': 'Site navigation',
  'LIGA, mainkan intro': 'LIGA, replay intro', 'Tukar ke paparan cerah': 'Switch to light theme', 'Tukar ke paparan gelap': 'Switch to dark theme',
  'Apa itu': 'What is', 'Liga Mahasiswa ialah sebuah gerakan mahasiswa yang membawa arus perubahan.': 'Liga Mahasiswa is a student movement driving change.',
  'Kami adalah gerakan non-partisan.': 'We are a non-partisan movement.',
  'Fokus kami adalah untuk memperjuangkan keadilan sosial, membudayakan intelektualisme dan mempertahankan autonomi mahasiswa.': 'Our focus is to advance social justice, nurture intellectualism and defend student autonomy.',
  'Teras Perjuangan Kami.': 'Our Core Principles.', 'Keadilan Sosial': 'Social Justice', 'Intelektualisme': 'Intellectualism', 'Autonomi': 'Autonomy',
  'Kami memperjuangkan hak asasi mahasiswa, menentang penindasan dan memastikan kebebasan mahasiswa yang saksama.': 'We defend student rights, oppose oppression and uphold equal freedom for every student.',
  'Intelektualisme sebagai landasan. Kami memperkasa mahasiswa, menyemarakkan wacana kritis dan mengambil pendirian tegas dalam setiap isu.': 'Intellectualism is our foundation. We empower students, encourage critical discourse and take a clear stand on the issues that matter.',
  'Mahasiswa berhak bersuara. Kami memperjuangkan pemerkasaan dan autonomi demi memartabatkan kuasa mahasiswa di dalam serta luar kampus.': 'Students have a right to speak. We work for empowerment and autonomy, strengthening student voices on and beyond campus.',
  'Jawatankuasa Kebangsaan Liga.': 'Liga National Committee.', 'Jawatankuasa Liga.': 'Liga Committee.', 'Cawangan Liga.': 'Liga Chapters.',
  'Presiden': 'President', 'Timbalan Presiden': 'Deputy President', 'Setiausaha': 'Secretary', 'Bendahari': 'Treasurer',
  'Semua Cawangan': 'All Chapters', 'Sertai': 'Join the', 'Perjuangan!': 'Movement!', 'Sertai Perjuangan, daftar Liga': 'Join the movement, register with Liga',
  'Dasar Privasi': 'Privacy Policy', 'Terma dan Syarat': 'Terms and Conditions',
  'Satu jaringan mahasiswa. Kita berkongsi prinsip dan bergerak bersama untuk keadilan sosial, intelektualisme dan autonomi mahasiswa.': 'One student network. Shared principles and collective action for social justice, intellectualism and student autonomy.',
  'Media Liga.': 'Liga Media.', 'Hantaran sebelumnya': 'Previous post', 'Hantaran seterusnya': 'Next post', 'Pilih hantaran': 'Choose a post',
  'Pilih teras perjuangan': 'Choose a core principle', 'Pengenalan Liga Mahasiswa': 'Liga Mahasiswa introduction', 'Terus ke laman': 'Continue to site',
  'Potret contoh': 'Sample portrait', 'Nama belum dibekalkan': 'Name not yet supplied',
  'Kenali penggerak gerakan, dari kebangsaan ke kampus.': 'Meet the people behind the movement, nationally and on campus.',
  'Satu gerakan, merentasi kampus.': 'One movement, across campuses.',
  'Daftar sebagai Ahli Liga.': 'Become a Liga Member.', 'Langkah pertama untuk bergerak bersama.': 'Your first step towards collective action.',
  'Langkah pertama untuk perjuangan.': 'Your first step towards the struggle.',
  'Peribadi': 'Personal', 'Pengajian': 'Education', 'Soalan': 'Questions', 'Bahagian borang': 'Form sections',
  'Nama Penuh': 'Full Name', 'Emel': 'Email', 'Nombor Telefon': 'Phone Number', 'Kod Negara': 'Country Code',
  'Alamat Menetap': 'Residential Address', 'Institusi': 'Institution', 'Pilih institusi': 'Select an institution', 'Lain-lain': 'Other',
  'Nama Institusi': 'Institution Name', 'Akronim Institusi': 'Institution Acronym', 'Kampus': 'Campuses', 'Fakulti': 'Faculty', 'Kursus': 'Course', 'Peringkat': 'Level', 'Pilih peringkat': 'Select a level',
  'Status': 'Status', 'Pilih status': 'Select a status', 'Mahasiswa': 'Student', 'Alumni': 'Alumni',
  'Tahun': 'Year',
  'Asasi': 'Foundation', 'Lain-Lain': 'Other', 'Nyatakan Peringkat': 'Specify Level', 'Kategori': 'Category', 'Pilih kategori': 'Select a category',
  'Pelajar': 'Student', 'Nyatakan Kategori': 'Specify Category', 'Pilih jawapan': 'Select an answer', 'Ya': 'Yes', 'Tidak': 'No',
  'Adakah anda berminat untuk memulakan gerakan Liga di kampus anda?': 'Are you interested in starting a Liga movement on your campus?',
  'Berminat memulakan gerakan Liga di kampus anda?': 'Interested in starting a Liga movement on your campus?',
  'Ceritakan pengalaman anda dalam kepimpinan, aktivisme atau kerja berpasukan.': 'Tell us about your experience in leadership, activism or teamwork.',
  'Kenapa anda berminat untuk menyertai Liga Mahasiswa Malaysia?': 'Why are you interested in joining Liga Mahasiswa Malaysia?',
  'Apakah kemahiran atau sumbangan yang boleh anda berikan kepada Liga?': 'What skills or contributions can you bring to Liga?',
  'Semak borang': 'Review form', 'Belum dihantar.': 'Not submitted.', 'Semakan borang.': 'Form review.', 'Kembali sunting': 'Back to edit',
  'Sila lengkapkan medan ini.': 'Please complete this field.',
  'Sila semak nilai medan ini.': 'Please check this field.',
  'Hantar': 'Submit', 'Permohonan belum dihantar.': 'Application not submitted.',
  'Berjaya': 'Success', 'Ralat': 'Error',
  'Pendaftaran tidak dapat diterima.': 'Registration could not be accepted.',
  'Emel ini sudah berdaftar dengan Liga.': 'This email address is already registered with Liga.',
  'Nombor telefon ini sudah berdaftar dengan Liga.': 'This phone number is already registered with Liga.',
  'Sahkan': 'Verify', 'Disahkan': 'Verified',
  'Menghantar pautan…': 'Sending the link…',
  'Pautan pengesahan telah dihantar ke emel anda.': 'A verification link has been sent to your email.',
  'Emel anda telah disahkan.': 'Your email has been verified.',
  'Sahkan emel anda melalui pautan dalam emel, kemudian tekan Hantar semula.': 'Verify your email through the link in your email, then press Submit again.',
  'Pautan tidak dapat dihantar. Sila cuba lagi.': 'The link could not be sent. Please try again.',
  'Sila tunggu sebentar sebelum meminta pautan baharu.': 'Please wait a moment before requesting a new link.',
  'Pengesahan emel tidak tersedia. Sila cuba lagi nanti.': 'Email verification is not available. Please try again later.',
  'Pengesahan emel tidak berjaya.': 'Email verification failed.',
  'Pengesahan emel': 'Email verification',
  'Mengesahkan pautan…': 'Verifying the link…',
  'Emel disahkan.': 'Email verified.',
  'Emel anda telah disahkan. Kembali ke borang pendaftaran untuk menghantar permohonan.': 'Your email has been verified. Return to the registration form to submit your application.',
  'Pautan tidak sah.': 'Invalid link.',
  'Pautan ini telah digunakan atau tamat tempoh. Kembali ke borang dan hantar pautan baharu.': 'This link has been used or has expired. Return to the form and send a new link.',
  'Pautan tidak dapat disahkan.': 'The link could not be verified.',
  'Sambungan terganggu. Buka pautan ini sekali lagi.': 'The connection was interrupted. Open this link again.',
  'Kembali ke borang': 'Back to the form',
  'Buka borang pendaftaran': 'Open the registration form',
  'Pengesahan berjaya': 'Verification complete',
  'Nama pengguna ini tidak mengikut format Instagram: jangan mulakan atau akhiri dengan noktah, dan jangan guna dua noktah berturut-turut.': 'This username does not follow Instagram’s format: do not start or end with a period, and do not use two periods in a row.',
  'Permohonan telah dihantar.': 'Application submitted.', 'Permohonan tidak dapat dihantar.': 'Application could not be submitted.',
  'Permohonan anda telah dihantar. Terima kasih telah menyertai Liga.': 'Your application has been sent. Thank you for joining Liga.',
  'Penghantaran belum disambungkan. Tiada maklumat dihantar atau disimpan.': 'Submission is not connected yet. No information has been sent or saved.',
  'Sistem sementara tidak boleh menerima permohonan. Sila cuba lagi nanti.': 'The system cannot accept the application right now. Please try again later.',
  'Nama tidak sah. Gunakan huruf, ruang, noktah, sempang atau apostrof sahaja.': 'Invalid name. Use only letters, spaces, periods, hyphens or apostrophes.',
  'Alamat emel tidak sah.': 'Invalid email address.', 'Nombor telefon tidak sah.': 'Invalid phone number.', 'Nombor telefon tidak sah. Gabungkan kod negara dan nombor, tanpa plus atau spasi.': 'Invalid phone number. Combine country code and number, without plus or spaces.',
  'Foto ilustrasi': 'Illustrative photo',
  'Borang lengkap dan telah disemak dalam tab ini. Penghantaran kepada Liga belum tersedia.': 'Your form has been reviewed in this tab. Submission to Liga is not available yet.',
  'Ahli Liga.': 'Liga Members.', 'Kenali warga yang menggerakkan Liga.': 'Meet the people who make Liga a movement.',
  'Cari nama atau Liga ID': 'Search by name or Liga ID', 'Contohnya #1337…': 'For example #1337…', 'Cari ahli': 'Find member', 'Cari': 'Search', 'Cuba': 'Try',
  'Masukkan nama atau ID untuk melihat kad ahli.': 'Enter a name or ID to view a member card.', 'Masukkan nama atau Liga ID.': 'Enter a name or Liga ID.',
  'Tiada padanan dalam direktori demo. Cuba #1, #100 atau #1337.': 'No match in the sample directory. Try #1, #100 or #1337.',
  'Tiada padanan ditemui. Cuba nama atau Liga ID lain.': 'No match found. Try another name or Liga ID.',
  'Kembali ke Utama': 'Back to Home', 'Draf untuk semakan dan pengesahan Liga.': 'Draft awaiting review and approval by Liga.',
  'Maklumat peribadi': 'Personal information', 'Kandungan pihak ketiga': 'Third-party content', 'Sebelum pelancaran rasmi': 'Before the official launch',
  'Status laman': 'Site status', 'Potret dan media': 'Portraits and media',
  'Draf, menunggu semakan dan pengesahan Liga.': 'Draft awaiting review and approval by Liga.',
  'Borang pendaftaran dan portal ahli belum diaktifkan. Laman ini belum mengumpulkan maklumat melalui borang atau akaun ahli.': 'Registration submission and the member portal are not connected yet. This site does not collect information through forms or member accounts.',
  'Media Liga memaparkan imej Instagram. Apabila sambungan rasmi diaktifkan, imej dimuatkan daripada pelayan Meta. Membuka pautan Instagram membawa anda ke perkhidmatan pihak ketiga yang mempunyai dasar privasinya sendiri.': 'Liga Media displays Instagram images. When the official connection is enabled, images load from Meta servers. Instagram links open a third-party service with its own privacy policy.',
  'Butiran pengendali laman, hubungan privasi, penyedia hosting, log pelayan dan tempoh penyimpanan data perlu disahkan sebelum dasar rasmi diterbitkan.': 'The site operator, privacy contact, hosting provider, server logs and retention periods must be confirmed before the official policy is published.',
  'Laman ini memperkenalkan Liga Mahasiswa. Pendaftaran dan portal ahli belum diaktifkan.': 'This site introduces Liga Mahasiswa. Registration submission and the member portal are not connected yet.',
  'Potret jawatankuasa dalam pratonton ini ialah imej ilustrasi. Hantaran Instagram dipautkan kepada sumber asalnya.': 'Committee portraits in this preview are illustrative images. Instagram posts link to their original sources.',
  'Terma penggunaan, hak kandungan dan butiran pengendali perlu disemak dan diluluskan oleh Liga sebelum diterbitkan sebagai terma rasmi.': 'Terms of use, content rights and operator details must be reviewed and approved by Liga before publication as official terms.',
};
// Placeholders are examples themselves, without a redundant Example prefix.
Object.entries(translations).forEach(([my, en]) => {
  if (my.startsWith('Contoh: ')) translations[my.slice(8)] = en.replace(/^Example: /, '');
});
translations['Mencari ahli...'] = 'Searching members...';
translations['Salin alamat emel'] = 'Copy email address';
translations['Alamat emel disalin.'] = 'Email address copied.';
translations['Tidak dapat menyalin alamat emel. Cuba lagi.'] = 'Could not copy the email address. Try again.';
translations['Tidak dapat menyalin. Pilih dan salin alamat emel ini.'] = 'Could not copy. Select and copy this email address.';
Object.assign(translations, {
  'Kampus Liga.': 'Liga Campuses.', 'Semua Kampus': 'All Campuses', 'Kembali ke Kampus': 'Back to Campuses',
  'Kampus tidak tersedia.': 'Campus unavailable.', 'Kampus ini tidak tersedia dalam direktori semasa.': 'This campus is not available in the current directory.',
  'Tentang kampus': 'About the campus', 'Navigasi kampus': 'Campus navigation', 'Kampus lain': 'Other campuses',
  'Ikuti perkembangan kampus dan hubungi kami di Instagram.': 'Follow campus updates and contact us on Instagram.',
  'Autonomi Kampus': 'Campus Autonomy', 'Autonomi Mahasiswa': 'Student Autonomy', 'Mahasiswa Merakyat': 'Students with the People', 'Semangat Solidariti': 'Spirit of Solidarity',
});
translations['Tempat Tinggal'] = 'Place of Residence';
translations['Anda boleh meneruskan pendaftaran dalam tab borang.'] = 'You can continue your registration in the form tab.';
translations['Pautan ini telah digunakan atau tamat tempoh. Minta pautan baharu dalam borang pendaftaran.'] = 'This link has been used or has expired. Request a new link in the registration form.';
translations['Sila semak:'] = 'Please check:';
translations['Sila lengkapkan:'] = 'Please complete:';
translations['Emel belum disahkan.'] = 'Email has not been verified.';
translations['Menghantar pendaftaran...'] = 'Submitting registration...';
translations['Tahniah, selamat datang ke gerakan!'] = 'Congratulations, welcome to the movement!';
translations['Anda kini ahli Liga Mahasiswa Malaysia. Bersama, kita memperjuangkan perubahan.'] = 'You are now a member of Liga Mahasiswa Malaysia. Together, we work for change.';
translations['Carian tidak tersedia. Sila cuba lagi.'] = 'Search is unavailable. Please try again.';
const reverse = new Map(Object.entries(translations).map(([my, en]) => [en, my]));
let language: Language = 'MY';
// The verification email links back with `?b=` so the confirmation page opens
// in the language the form was filled in, before any preference is stored.
const requestedLanguage = new URLSearchParams(location.search).get('b');
language = requestedLanguage === 'EN' ? 'EN' : 'MY';
try {
  if (requestedLanguage === 'EN' || requestedLanguage === 'MY') sessionStorage.setItem('liga-language', requestedLanguage);
  else language = sessionStorage.getItem('liga-language') === 'EN' ? 'EN' : 'MY';
  document.documentElement.dataset.theme = sessionStorage.getItem('liga-theme') === 'light' ? 'light' : 'dark';
} catch { /* Preferences work without storage. */ }
document.documentElement.lang = language === 'MY' ? 'ms' : 'en';
const originalTitle = document.title;

export function translate(value: string): string {
  const source = (reverse.get(value) || value).replace(/\s*[\u2013\u2014]\s*/g, ', ');
  if (language === 'MY') return source;
  if (/^\d+ kad contoh ditemui\.$/.test(source)) return `${source.match(/^\d+/)![0]} sample card(s) found.`;
  if (/^\d+ kad ahli ditemui\.$/.test(source)) return `${source.match(/^\d+/)![0]} member card(s) found.`;
  if (source.startsWith('Potret ilustrasi untuk ')) return source.replace('Potret ilustrasi untuk ', 'Illustrative portrait for ');
  if (source === 'Potret ilustrasi') return 'Illustrative portrait';
  return translations[source] || source;
}

export function currentLanguage(): 'MY' | 'EN' {
  return language;
}

export function setupPreferences(): void {
  const requestedEnglish = new URLSearchParams(location.search).get('english');
  // Sheet English is authoritative. Ignore any session preference left by the
  // discontinued automatic trial; the archive is available only by explicit URL.
  const originalEnglishMode = requestedEnglish === 'original';
  setupCurrentYear();
  setupSidebar();
  setupPageTransitions();
  if (!document.querySelector('#intro-gate')) markIntroSeen();
  const toggle = document.querySelector<HTMLButtonElement>('#language-toggle');
  const theme = document.querySelector<HTMLButtonElement>('#theme-toggle');
  const records = new WeakMap<Text, { source: string; rendered: string }>();
  const attributes = new WeakMap<Element, Map<string, { source: string; rendered: string }>>();
  let observer: MutationObserver;
  const render = (): void => {
    observer?.disconnect();
    document.documentElement.lang = language === 'MY' ? 'ms' : 'en';
    document.title = document.body.dataset.page === 'privacy-policy' || originalTitle.includes('Privacy Policy')
      ? `${language === 'MY' ? 'Dasar Privasi' : 'Privacy Policy'} | Liga Mahasiswa`
      : document.body.dataset.page === 'terms-and-conditions' || originalTitle.includes('Terms and Conditions')
        ? `${language === 'MY' ? 'Terma dan Syarat' : 'Terms and Conditions'} | Liga Mahasiswa`
        : originalTitle.replace(/\b(Utama|Sejarah|Jawatankuasa|Kampus|Daftar|Ahli)\b/g, word => language === 'EN' ? translations[word] : word);
    document.querySelectorAll<HTMLMetaElement>('meta[data-my][data-en]').forEach(meta => {
      meta.content = (language === 'MY' ? meta.dataset.my : meta.dataset.en) || meta.content;
    });
    const pageTitle = document.querySelector<HTMLMetaElement>('meta[property="og:title"][data-my]');
    if (pageTitle) document.title = pageTitle.content;
    document.querySelector('meta[property="og:locale"]')?.setAttribute('content', language === 'MY' ? 'ms_MY' : 'en_MY');
    // Page headings pair a roman word with an italic Exposure accent. The
    // authored pairs live in data attributes so the text walker cannot split them.
    document.querySelectorAll<HTMLElement>('[data-title-my]').forEach(element => {
      const html = language === 'MY' ? element.dataset.titleMy
        : originalEnglishMode ? element.dataset.titleEnOriginal ?? element.dataset.titleEn : element.dataset.titleEn;
      if (html !== undefined) {
        if (element.hasAttribute('data-copy-plain')) {
          if (element.textContent !== html) element.textContent = html;
        } else if (element.innerHTML !== html) element.innerHTML = html;
      }
    });
    document.querySelectorAll<HTMLElement>('[data-label-my]').forEach(element => {
      element.setAttribute('aria-label', (language === 'MY' ? element.dataset.labelMy
        : originalEnglishMode ? element.dataset.labelEnOriginal : element.dataset.labelEn) || '');
    });
    // Explicit option values keep translation from changing form data.
    document.querySelectorAll<HTMLOptionElement>('option:not([value])').forEach(option => { option.value = option.textContent || ''; });
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode as Text;
      const locked = node.parentElement?.closest('[translate="no"]');
      if ((locked && locked !== document.documentElement) || node.parentElement?.closest('script,style,textarea,input,#form-review-details')) continue;
      const existing = records.get(node);
      const source = existing && node.data === existing.rendered ? existing.source : node.data;
      const trimmed = source.trim();
      const rendered = trimmed ? source.replace(trimmed, translate(trimmed)) : source;
      records.set(node, { source, rendered });
      if (node.data !== rendered) node.data = rendered;
    }
    document.querySelectorAll('[placeholder],[aria-label],[title]').forEach(element => {
      const locked = element.closest('[translate="no"]');
      if (locked && locked !== document.documentElement) return;
      const states = attributes.get(element) || new Map();
      for (const name of ['placeholder', 'aria-label', 'title']) {
        const value = element.getAttribute(name);
        if (value === null) continue;
        const previous = states.get(name);
        const source = previous && value === previous.rendered ? previous.source : value;
        const rendered = translate(source);
        states.set(name, { source, rendered });
        if (value !== rendered) element.setAttribute(name, rendered);
      }
      attributes.set(element, states);
    });
    if (toggle) toggle.textContent = language;
    toggle?.setAttribute('aria-label', language === 'MY' ? 'MY, switch to English' : 'EN, tukar ke Bahasa Melayu');
    const light = document.documentElement.dataset.theme === 'light';
    theme?.setAttribute('aria-label', translate(light ? 'Tukar ke paparan gelap' : 'Tukar ke paparan cerah'));
    const names = new Intl.DisplayNames([language === 'MY' ? 'ms' : 'en'], { type: 'region' });
    document.querySelectorAll<HTMLOptionElement>('option[data-country]').forEach(option => {
      const next = `${option.value} (${names.of(option.dataset.country!) || option.dataset.country})`;
      if (option.textContent !== next) option.textContent = next;
    });
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', light ? '#ffffff' : '#000000');
    observer.observe(document.body, { childList: true, subtree: true, characterData: true });
  };
  observer = new MutationObserver(render);
  toggle?.addEventListener('click', () => {
    language = language === 'MY' ? 'EN' : 'MY';
    try { sessionStorage.setItem('liga-language', language); } catch { /* Optional. */ }
    render();
    window.dispatchEvent(new Event('liga:preferences'));
  });
  theme?.addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
    document.documentElement.dataset.theme = next;
    try { sessionStorage.setItem('liga-theme', next); } catch { /* Optional. */ }
    render();
    window.dispatchEvent(new Event('liga:preferences'));
  });
  render();
}
