import { elementRows } from './site-content';
export type AksiPair = [string, string];
export type AksiItem = { title: AksiPair; text: AksiPair };
export type AksiCategory = { id: string; title: AksiPair; items: AksiItem[] };
const item = (my: string, en: string, textMy: string, textEn: string): AksiItem => ({ title: [my, en], text: [textMy, textEn] });

// User-supplied Malay copy is kept verbatim. No dates, outcomes or source links
// are inferred. Category photographs are illustrative, not verified event IDs.
export const authoredAksiCategories: AksiCategory[] = [
  { id: 'demonstrasi', title: ['Demonstrasi', 'Demonstrations'], items: [
    item('Demonstrasi Petani', "Farmers' Demonstration",
      'Mobilisasi jalanan bersama golongan petani bagi menuntut penetapan harga siling hasil pertanian.',
      'Street mobilisation alongside farmers demanding a ceiling price for agricultural produce.'),
    item('Demonstrasi Hari Pekerja', "Workers' Day Demonstration",
      'Perarakan jalanan sempena sambutan Hari Pekerja yang membawa tuntutan pemansuhan PTPTN dan pelaksanaan pendidikan percuma.',
      "A Workers' Day march calling for the abolition of PTPTN and the implementation of free education."),
    item('Himpunan Undur Azam Baki', 'Undur Azam Baki Rally',
      'Perarakan protes waktu malam di ibu kota bagi membantah pelanjutan kontrak Ketua Pesuruhjaya SPRM.',
      'A night-time protest march in the capital opposing the extension of the MACC Chief Commissioner’s contract.'),
    item('Gempur Rasuah Sabah', 'Gempur Rasuah Sabah',
      'Mobilisasi jalanan di Sabah bagi bersolidariti bersama gerakan mahasiswa tempatan dalam menentang isu korupsi dan salah guna kuasa.',
      'Street mobilisation in Sabah in solidarity with local student movements against corruption and abuse of power.'),
    item('Intervensi Taklimat Tatatertib HEP', 'HEP Disciplinary Briefing Intervention',
      'Aksi konfrontasi aman membentangkan kain rentang protes secara berdepan semasa sesi penerangan peraturan tatatertib oleh pentadbiran universiti.',
      'A peaceful direct action displaying a protest banner during the university administration’s briefing on disciplinary regulations.'),
    item('Himpunan Banteras Hukuman Tatatertib Terus', 'Rally Against Summary Disciplinary Punishment',
      'Demonstrasi besar-besaran di dalam kampus sehingga ke bangunan Canseleri bagi membantah pelaksanaan perintah berkurung dan saman terus terhadap pelajar.',
      'A large campus demonstration reaching the Chancellery to oppose curfews and on-the-spot fines imposed on students.'),
    item('Perhimpunan Mansuh AUKU', 'Mansuh AUKU Rally',
      'Perarakan mahasiswa ke bangunan Parlimen bagi mendesak pemansuhan penuh AUKU, Akta UiTM, dan Akta IPTS.',
      'A student march to Parliament demanding the full repeal of AUKU, the UiTM Act, and the Private Higher Educational Institutions Act.'),
  ] },
  { id: 'kempen', title: ['Kempen', 'Campaigns'], items: [
    item('Sekretariat Tangkap Mafia Korporat', 'Sekretariat Tangkap Mafia Korporat',
      'Gabungan tekanan berterusan bersama masyarakat sivil bagi mendesak pertanggungjawaban terhadap skandal korupsi elit dan institusi penguatkuasaan.',
      'A sustained coalition with civil society demanding accountability for corruption scandals involving elites and enforcement institutions.'),
    item('Kempen Pendidikan Percuma', 'Free Education Campaign',
      'Usaha konsolidasi gerakan mahasiswa nasional bagi memperjuangkan pendidikan tinggi percuma sebagai hak asasi dan alat pembebasan sosial.',
      'Consolidating the national student movement to advocate free higher education as a fundamental right and a means of social liberation.'),
    item('Kempen Mansuh AUKU', 'Mansuh AUKU Campaign',
      'Advokasi berterusan menuntut pemansuhan akta yang menyekat autonomi mahasiswa serta pengguguran semua prosiding tatatertib pelajar.',
      'Ongoing advocacy to repeal laws restricting student autonomy and to drop all student disciplinary proceedings.'),
    item('Kempen #UMBlackWave', '#UMBlackWave Campaign',
      'Gerakan solidariti mempertahankan kebebasan berpersatuan bagi melawan tindakan saman sivil universiti terhadap penggunaan nama institusi oleh gerakan pelajar.',
      'A solidarity movement defending freedom of association against the university’s civil lawsuit over student movements using the institution’s name.'),
    item('Kempen Pilihan Raya Kampus', 'Campus Election Campaign',
      'Eksperimen politik kampus alternatif yang mengetengahkan pencalonan terbuka daripada seluruh masyarakat kampus tanpa pembiayaan parti politik.',
      'An alternative campus political experiment promoting open nominations from the entire campus community without political-party funding.'),
    item('Sekretariat Himpun', 'Sekretariat Himpun',
      'Gabungan advokasi bersama organisasi masyarakat sivil bagi mempertahankan hak perhimpunan aman dan ruang demokrasi rakyat.',
      'An advocacy coalition with civil society organisations defending the right to peaceful assembly and public democratic space.'),
    item('Kempen Hands Off NGO', 'Hands Off NGO Campaign',
      'Inisiatif solidariti mempertahankan kebebasan organisasi masyarakat sivil dan rakan gerakan daripada tekanan pihak berkuasa.',
      'A solidarity initiative defending the independence of civil society organisations and fellow movements against pressure from the authorities.'),
  ] },
  { id: 'awam', title: ['Awam', 'Public Initiatives'], items: [
    item('Buku Jalanan', 'Buku Jalanan',
      'Pengambilalihan ruang awam di sekitar ibu kota untuk aktiviti bacaan buku percuma dan deklamasi puisi bersama masyarakat umum.',
      'Reclaiming public spaces around the capital for free reading activities and poetry recitals with the public.'),
    item('Watch Party "Perhimpunan Haram"', '"Perhimpunan Haram" Watch Party',
      'Penganjuran tayangan video dan bicara terbuka di luar pintu pagar universiti sebagai protes terhadap sekatan program ilmiah di dalam kampus.',
      'A video screening and open discussion outside the university gates, protesting restrictions on intellectual programmes on campus.'),
    item('Dapur Liga', 'Dapur Liga',
      'Inisiatif kesukarelawanan mengagihkan makanan percuma bagi menyantuni mahasiswa serta pekerja sokongan kampus dalam mendepani isu kos sara hidup.',
      'A volunteer initiative distributing free food to support students and campus support workers facing rising living costs.'),
    item('Kenduri Plakat', 'Kenduri Plakat',
      'Sesi berkumpul secara terbuka bagi menghasilkan sepanduk, plakat, dan bahan kreatif bersama mahasiswa menjelang sesuatu perhimpunan.',
      'An open gathering to make banners, placards, and creative materials with students ahead of a rally.'),
    item('Podcast Tak Sekolah', 'Tak Sekolah Podcast',
      'Siaran audio siar santai dari ruang bas kolektif bagi mengupas isu semasa mahasiswa dan politik negara di platform media sosial.',
      'An informal podcast from a collective’s bus space, discussing current student issues and national politics on social media.'),
    item('Podcast Jalan Terus', 'Jalan Terus Podcast',
      'Program bual bicara kolaborasi bersama rakan masyarakat sivil bagi membincangkan perkembangan aktivisme dan isu rakyat.',
      'A collaborative talk programme with civil society partners discussing developments in activism and issues affecting the people.'),
    item('Pesta Pemansuhan AUKU', 'AUKU Abolition Festival',
      'Acara kebudayaan terbuka yang menggabungkan pameran arkib sejarah perlawanan mahasiswa, persembahan muzik, dan jamuan lintas generasi aktivis.',
      'An open cultural event combining an archival exhibition of student resistance, musical performances, and a meal bringing together generations of activists.'),
  ] },
  { id: 'intelektualisme', title: ['Intelektualisme', 'Intellectualism'], items: [
    item('Sembang Pacak', 'Sembang Pacak',
      'Pentas diskusi terbuka di ruang kampus yang mempertemukan pelbagai aliran organisasi pelajar bagi membahaskan isu kampus dan rakyat secara bersemuka.',
      'An open campus discussion platform bringing together different student organisations to debate campus and public issues face to face.'),
    item('Teratak Aktivisme', 'Teratak Aktivisme',
      'Bengkel pengkaderan asas bagi mendedahkan mahasiswa kepada sejarah kuasa pelajar, demokrasi, dan kerangka analisis sosial.',
      'An introductory activist training workshop introducing students to the history of student power, democracy, and frameworks for social analysis.'),
    item('Konferensi Perlawanan', 'Resistance Conference',
      'Diskusi intelektual rentas negara bersama gerakan mahasiswa serantau bagi bertukar strategi mobilisasi dan pengorganisasian massa.',
      'A cross-border intellectual discussion with regional student movements exchanging strategies for mobilisation and mass organising.'),
    item('Diskusi Debat PTPTN', 'PTPTN Debate Discussion',
      'Sesi tayangan dan bedah hujah wacana dasar bagi merangka falsafah serta pelan pelaksanaan pendidikan tinggi percuma.',
      'A screening and analysis of policy debate arguments to develop the philosophy and implementation plan for free higher education.'),
    item('Debat Terbuka Silang Bicara', 'Silang Bicara Open Debate',
      'Pertembungan wacana terbuka bersama figura politik arus perdana bagi mempertahankan peranan mahasiswa sebagai jurubicara rakyat.',
      'An open debate with mainstream political figures defending students’ role as a voice for the people.'),
    item('Meja Bulat Mahasiswa', 'Student Roundtable',
      'Forum perbincangan dasar yang menghimpunkan wakil gerakan pelajar bagi merangka hala tuju reformasi institusi pengajian tinggi negara.',
      'A policy discussion forum bringing together student movement representatives to chart reforms for the country’s higher education institutions.'),
    item('Kongres Mahasiswa', 'Student Congress',
      'Persidangan perbahasan usul berformatkan parlimen khusus buat gerakan pelajar seluruh negara bagi meluluskan tuntutan autonomi dan reformasi pendidikan.',
      'A parliamentary-style congress for student movements nationwide to debate and approve demands for autonomy and education reform.'),
    item('Kongres Anak Muda', 'Youth Congress',
      'Persidangan alternatif berskala nasional yang menghimpunkan organisasi belia dan mahasiswa bagi menggubal resolusi tuntutan rakyat di luar kerangka arus perdana.',
      'An alternative national congress bringing together youth and student organisations to formulate resolutions on public demands outside mainstream frameworks.'),
  ] },
];

const sheetCategories: AksiCategory[] = [];
for (const row of elementRows('aksi')) {
  let category = sheetCategories.find(entry => entry.title[0] === row.my.KATEGORI);
  if (!category) {
    category = { id: `kategori-${sheetCategories.length + 1}`, title: [row.my.KATEGORI, row.en.KATEGORI], items: [] };
    sheetCategories.push(category);
  }
  category.items.push(item(row.my.ELEMEN, row.en.ELEMEN, row.my.PENERANGAN, row.en.PENERANGAN));
}
export const aksiCategories: AksiCategory[] = sheetCategories.length ? sheetCategories : authoredAksiCategories;
