import { countryOptions } from './country-codes';
import { translate, currentLanguage } from './preferences';
import { sanitizeInstagram, sanitizeName, validInstagram, validName, validEmail } from './validation';
import { campuses } from './committee-data';
import { registrationNotice } from './notice';

const institutions = [
  ['UM', 'Universiti Malaya'], ['USM', 'Universiti Sains Malaysia'], ['UKM', 'Universiti Kebangsaan Malaysia'],
  ['UPM', 'Universiti Putra Malaysia'], ['UTM', 'Universiti Teknologi Malaysia'], ['UUM', 'Universiti Utara Malaysia'],
  ['UIAM', 'Universiti Islam Antarabangsa Malaysia'], ['UNIMAS', 'Universiti Malaysia Sarawak'], ['UMS', 'Universiti Malaysia Sabah'],
  ['UPSI', 'Universiti Pendidikan Sultan Idris'], ['USIM', 'Universiti Sains Islam Malaysia'], ['UiTM', 'Universiti Teknologi MARA'],
  ['UMT', 'Universiti Malaysia Terengganu'], ['UTHM', 'Universiti Tun Hussein Onn Malaysia'], ['UTeM', 'Universiti Teknikal Malaysia Melaka'],
  ['UniMAP', 'Universiti Malaysia Perlis'], ['UniSZA', 'Universiti Sultan Zainal Abidin'], ['UMK', 'Universiti Malaysia Kelantan'],
  ['UPNM', 'Universiti Pertahanan Nasional Malaysia'], ['UMPSA', 'Universiti Malaysia Pahang Al-Sultan Abdullah'],
];

export const registrationMarkup = `<div class="registration-intro"><h1 class="route-title" translate="no" data-title-my="Daftar <em>Liga</em>" data-title-en="Join <em>Liga</em>">Daftar <em>Liga</em></h1><p>Langkah pertama untuk perjuangan.</p></div>
<div class="registration-layout"><nav class="form-outline" aria-label="Bahagian borang"><a href="#peribadi">Peribadi</a><a href="#pengajian">Pengajian</a><a href="#soalan">Soalan</a></nav>
<form id="registration-form" class="registration-form" method="post">
<fieldset id="peribadi"><legend>Peribadi</legend><div class="form-fields">
<div class="form-field full-width"><label for="full-name">Nama Penuh</label><input id="full-name" name="fullName" autocomplete="name" required maxlength="150" /></div>
<div class="form-field full-width"><label for="email">Emel</label><div class="verify-entry"><input id="email" name="email" type="email" autocomplete="email" autocapitalize="none" spellcheck="false" required maxlength="254" /><button type="button" class="control-button control-outline verify-send" id="verify-send">Sahkan</button></div><div class="field-messages"><p class="verify-status" id="verify-status" aria-live="polite"></p></div></div>
<div class="form-field full-width"><label for="phone">Nombor Telefon</label><div class="phone-entry"><div><label class="sr-only" for="country-code">Kod Negara</label><select id="country-code" name="countryCode" autocomplete="tel-country-code" required>${countryOptions()}</select></div><input id="phone" name="phone" type="tel" inputmode="tel" autocomplete="tel-national" required minlength="5" maxlength="15" pattern="[0-9]+" /></div></div>
<div class="form-field full-width"><label for="instagram">Instagram</label><div class="input-prefix"><span aria-hidden="true">@</span><input id="instagram" name="instagram" autocomplete="off" autocapitalize="none" spellcheck="false" required pattern="[A-Za-z0-9._]{1,30}" maxlength="30" /></div></div>
<div class="form-field full-width"><label for="address">Tempat Tinggal</label><input id="address" name="place" autocomplete="address-level2" required maxlength="150" /></div>
</div></fieldset>
<fieldset id="pengajian"><legend>Pengajian</legend><div class="form-fields">
<div class="form-field full-width"><label for="institution">Nama Institusi</label><select id="institution" name="institution" required><option value="">Pilih institusi</option>${institutions.map(([code, name]) => `<option value="${code}">${name} (${code})</option>`).join('')}<option value="other">Lain-lain</option></select></div>
<div class="form-field" id="other-institution-field" hidden><label for="other-institution">Nama Institusi</label><input id="other-institution" name="otherInstitution" autocomplete="organization" disabled maxlength="200" /></div>
<div class="form-field" id="institution-acronym-field" hidden><label for="institution-acronym">Akronim Institusi</label><input id="institution-acronym" name="institutionAcronym" autocomplete="organization" required maxlength="20" /></div>
<div class="form-field full-width"><label for="campus">Cawangan</label><input id="campus" name="cawangan" autocomplete="off" required maxlength="100" /></div>
<div class="form-field"><label for="faculty">Fakulti</label><input id="faculty" name="faculty" autocomplete="off" required maxlength="200" /></div>
<div class="form-field"><label for="course">Kursus</label><input id="course" name="course" autocomplete="off" required maxlength="200" /></div>
<div class="form-field"><label for="level">Peringkat</label><select id="level" name="level" required><option value="">Pilih peringkat</option><option value="Asasi">Asasi</option><option value="Diploma">Diploma</option><option value="Degree">Degree</option><option value="Master">Master</option><option value="PhD">PhD</option><option value="Lain-Lain">Lain-Lain</option></select></div>
<div class="form-field"><label for="status">Status</label><select id="status" name="status" required><option value="">Pilih status</option><option value="Mahasiswa">Mahasiswa</option><option value="Alumni">Alumni</option></select></div>
<div class="form-field full-width" id="tahun-field" hidden><div class="tahun-head"><label for="tahun">Tahun</label><output id="tahun-value" for="tahun">1</output></div><input id="tahun" name="tahun" type="range" min="1" max="10" step="1" value="1" required /><div class="tahun-scale" aria-hidden="true">${Array.from({ length: 10 }, (_, index) => `<span>${index + 1}</span>`).join('')}</div></div>
</div></fieldset>
<fieldset id="soalan"><legend>Soalan</legend><div class="form-fields">
<div class="form-field full-width"><label for="start-movement">Berminat memulakan gerakan Liga di kampus anda?</label><select id="start-movement" name="startMovement" required><option value="">Pilih jawapan</option><option value="Ya">Ya</option><option value="Tidak">Tidak</option></select></div>
<div class="form-field full-width"><label for="organization-involvement">Adakah anda ada terlibat dalam mana-mana organisasi atau gerakan?</label><select id="organization-involvement" name="organizationInvolvement" required aria-controls="current-organization-field"><option value="">Pilih jawapan</option><option value="yes">Ya</option><option value="no">Tidak</option></select></div>
<div class="form-field full-width" id="current-organization-field" hidden><label for="current-organization">Senaraikan organisasi semasa anda.</label><input id="current-organization" name="currentOrganization" disabled maxlength="500" /></div>
<div class="form-field full-width"><label for="leadership">Senaraikan pengalaman kepimpinan anda.</label><textarea id="leadership" name="leadershipExperience" rows="4" maxlength="4000"></textarea></div>
<div class="form-field full-width"><label for="motivation">Kenapa anda berminat untuk menyertai Liga Mahasiswa Malaysia?</label><textarea id="motivation" name="motivation" rows="4" required maxlength="4000"></textarea></div>
<div class="form-field full-width"><label for="contribution">Apakah kemahiran atau sumbangan yang boleh anda berikan kepada Liga?</label><textarea id="contribution" name="contribution" rows="4" required maxlength="4000"></textarea></div>
</div></fieldset>
${registrationNotice}
<div class="form-actions"><button type="submit" class="control-button control-primary" disabled aria-describedby="submission-issue">Hantar</button><span id="submission-issue" role="status" aria-live="polite" aria-atomic="true"></span></div>
</form></div>
<dialog class="registration-dialog" id="registration-dialog" aria-labelledby="submission-heading">
<div class="registration-dialog-body">
<p class="registration-dialog-label" id="submission-label">Berjaya</p>
<h2 id="submission-heading" tabindex="-1">Permohonan telah dihantar.</h2>
<p id="submission-message"></p>
<div class="registration-dialog-actions"><button type="button" class="control-button control-primary" id="dialog-close">Tutup</button></div>
</div>
</dialog>`;

export function setupRegistration(): void {
  const form = document.querySelector<HTMLFormElement>('#registration-form');
  if (!form) return;
  const examples: Record<string, string> = {
    'full-name': 'Contoh: Nur Aina binti Ahmad',
    email: 'Contoh: ain@example.com',
    phone: 'Contoh: 12345678',
    instagram: 'Contoh: nur.aina',
    address: 'Contoh: Petaling Jaya',
    'institution-acronym': 'Contoh: UniKL',
    campus: 'Contoh: MITEC',
    'other-institution': 'Contoh: Universiti Kuala Lumpur',
    faculty: 'Contoh: Sains Sosial',
    course: 'Contoh: Ekonomi',
    'current-organization': 'Contoh: Majlis Perwakilan Pelajar UKM',
    leadership: 'Presiden, Majlis Perundingan Pelajar Kebangsaan (MPPK) 2025/2026; Ahli, Lembaga Penasihat UKM',
    motivation: 'Contoh: Saya ingin memperjuangkan akses pendidikan yang adil.',
    contribution: 'Contoh: Saya boleh membantu reka bentuk dan pengurusan acara.',
  };
  Object.entries(examples).forEach(([id, example]) => {
    form.querySelector<HTMLInputElement | HTMLTextAreaElement>(`#${id}`)?.setAttribute('placeholder', example.replace(/^Contoh: /, ''));
  });
  form.noValidate = true;
  const level = form.querySelector<HTMLSelectElement>('#level')!;
  const status = form.querySelector<HTMLSelectElement>('#status')!;
  const tahunField = form.querySelector<HTMLElement>('#tahun-field')!;
  const tahun = form.querySelector<HTMLInputElement>('#tahun')!;
  const branchCode = new URLSearchParams(location.search).get('kampus') || new URLSearchParams(location.search).get('cawangan');
  const linkedCampus = campuses.find(campus => campus.id === branchCode && !campus.national);
  const linkedInstitution = institutions.find(([, name]) => name === linkedCampus?.institution);
  if (linkedCampus) form.querySelector<HTMLSelectElement>('#institution')!.value = linkedInstitution?.[0] || 'other';

  const institution = form.querySelector<HTMLSelectElement>('#institution')!;
  const otherInstitutionField = form.querySelector<HTMLElement>('#other-institution-field')!;
  const otherInstitutionInput = otherInstitutionField.querySelector<HTMLInputElement>('input')!;
  const institutionAcronymField = form.querySelector<HTMLElement>('#institution-acronym-field')!;
  const institutionAcronym = form.querySelector<HTMLInputElement>('#institution-acronym')!;
  if (linkedCampus && !linkedInstitution) {
    otherInstitutionInput.value = linkedCampus.institution;
    institutionAcronym.value = linkedCampus.shortName.replace(/^Liga Mahasiswa\s+/i, '');
  }
  const syncInstitution = (): void => {
    const other = institution.value === 'other';
    otherInstitutionField.hidden = !other;
    otherInstitutionInput.disabled = !other;
    otherInstitutionInput.required = other;
    institutionAcronymField.hidden = !other;
    institutionAcronym.disabled = !other;
    institutionAcronym.required = other;
  };
  institution.addEventListener('change', syncInstitution);
  syncInstitution();

  const syncStatus = (): void => {
    const isMahasiswa = status.value === 'Mahasiswa';
    tahunField.hidden = !isMahasiswa;
    tahun.disabled = !isMahasiswa;
    tahun.required = isMahasiswa;
  };
  status.addEventListener('change', syncStatus);
  syncStatus();

  const countrySelect = form.querySelector<HTMLSelectElement>('#country-code')!;
  const phone = form.querySelector<HTMLInputElement>('#phone')!;
  const email = form.querySelector<HTMLInputElement>('#email')!;
  const fullName = form.querySelector<HTMLInputElement>('#full-name')!;
  const instagram = form.querySelector<HTMLInputElement>('#instagram')!;
  const address = form.querySelector<HTMLInputElement>('#address')!;
  const institutionSelect = form.querySelector<HTMLSelectElement>('#institution')!;
  const campusInput = form.querySelector<HTMLInputElement>('#campus')!;
  const faculty = form.querySelector<HTMLInputElement>('#faculty')!;
  const course = form.querySelector<HTMLInputElement>('#course')!;
  const startMovement = form.querySelector<HTMLSelectElement>('#start-movement')!;
  const involvement = form.querySelector<HTMLSelectElement>('#organization-involvement')!;
  const organizationField = form.querySelector<HTMLElement>('#current-organization-field')!;
  const organization = form.querySelector<HTMLInputElement>('#current-organization')!;
  const leadership = form.querySelector<HTMLTextAreaElement>('#leadership')!;
  const motivation = form.querySelector<HTMLTextAreaElement>('#motivation')!;
  const contribution = form.querySelector<HTMLTextAreaElement>('#contribution')!;
  const verifySend = form.querySelector<HTMLButtonElement>('#verify-send')!;
  const verifyStatus = form.querySelector<HTMLElement>('#verify-status')!;
  const webAppUrl = import.meta.env.VITE_SHEETS_WEBAPP_URL?.trim();

  const syncInvolvement = (): void => {
    const involved = involvement.value === 'yes';
    organizationField.hidden = !involved;
    organization.disabled = !involved;
    organization.required = involved;
  };
  involvement.addEventListener('change', syncInvolvement);
  syncInvolvement();

  // E.164 keeps no trunk zero, so "0133128650" with +60 stores as 60133128650.
  const combinedPhone = (): string => countrySelect.value.replace('+', '') + phone.value.replace(/\D/g, '').replace(/^0+/, '');
  const validatePhone = (): boolean => {
    const value = combinedPhone();
    const error = errors.get(phone)!;
    phone.setCustomValidity('');
    if (!value.trim()) {
      phone.setCustomValidity(translate('Sila lengkapkan medan ini.'));
      phone.setAttribute('aria-invalid', 'true');
      error.textContent = translate('Sila lengkapkan medan ini.');
      error.classList.add('is-visible');
      return false;
    }
    if (!/^\d{6,15}$/.test(value)) {
      phone.setCustomValidity(translate('Nombor telefon tidak sah. Gabungkan kod negara dan nombor, tanpa plus atau spasi.'));
      phone.setAttribute('aria-invalid', 'true');
      error.textContent = translate('Nombor telefon tidak sah. Gabungkan kod negara dan nombor, tanpa plus atau spasi.');
      error.classList.add('is-visible');
      return false;
    }
    phone.setAttribute('aria-invalid', 'false');
    error.textContent = '';
    error.classList.remove('is-visible');
    return true;
  };
  const controls = Array.from(form.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>('input,select,textarea')).filter(control => control.id !== 'country-code');
  const errors = new Map<HTMLElement, HTMLElement>();
  for (const control of controls) {
    const error = document.createElement('p');
    error.id = `${control.id}-error`; error.className = 'field-error'; error.setAttribute('aria-live', 'polite');
    // The email field's error shares its reserved line with the verification
    // note, so the two never add a second empty row under the address.
    const field = control.closest('.form-field')!;
    (field.querySelector(':scope > .field-messages') ?? field).append(error);
    control.setAttribute('aria-describedby', error.id);
    errors.set(control, error);
  }
  const validate = (control: typeof controls[number]): boolean => {
    let message = '';
    control.setCustomValidity('');
    if (!control.disabled) {
      if (control instanceof HTMLInputElement && control.type === 'checkbox' && control.required && !control.checked) message = 'Sila setujui Terma dan Syarat serta baca Dasar Privasi.';
      else if (control.required && !control.value.trim()) message = 'Sila lengkapkan medan ini.';
      else if (control === fullName && !validName(control.value)) message = 'Nama tidak sah. Gunakan huruf, ruang, noktah, sempang atau apostrof sahaja.';
      else if (control === email && !validEmail(control.value)) message = 'Alamat emel tidak sah.';
      else if (control === phone) { return validatePhone(); }
      else if (!control.validity.valid) message = 'Sila semak nilai medan ini.';
    }
    control.setCustomValidity(translate(message));
    control.setAttribute('aria-invalid', String(Boolean(message)));
    const error = errors.get(control)!;
    error.textContent = translate(message); error.classList.toggle('is-visible', Boolean(message));
    // An invalid address needs its own line, so the verification note yields.
    if (control === email && message) verifyStatus.textContent = '';
    return !message;
  };

  // Instagram only gets a warning: a handle that breaks Instagram's own rules is
  // still submitted, because Liga staff can correct it later.
  const instagramWarning = document.createElement('p');
  instagramWarning.className = 'field-warning';
  instagramWarning.id = 'instagram-warning';
  instagramWarning.hidden = true;
  instagramWarning.textContent = translate('Nama pengguna ini tidak mengikut format Instagram: jangan mulakan atau akhiri dengan noktah, dan jangan guna dua noktah berturut-turut.');
  errors.get(instagram)!.before(instagramWarning);
  instagram.setAttribute('aria-describedby', `${errors.get(instagram)!.id} instagram-warning`);
  const syncInstagramWarning = (): void => {
    const value = instagram.value.trim();
    instagramWarning.hidden = !value || validInstagram(value);
  };

  // Email verification: the address is confirmed by a one-time link, so the
  // form can be filled at any pace and the stamp still holds when Hantar is
  // pressed. The button beside the field reports the state — "Sahkan" sends the
  // link, "Disahkan" means the address is proven — and the note under it says
  // what to do next.
  let linkSentFor = '';
  let verifiedFor = '';
  let verificationExpiresAt = 0;
  let expiryTimer = 0;
  let requestingLink = false;
  let pollTimer = 0;
  let pollsLeft = 0;
  let submitting = false;
  let updateSubmission = (): void => {};
  const setVerifyNote = (message: string): void => {
    verifyStatus.textContent = translate(message);
    // One message at a time: a note replaces the email's validation error rather
    // than drawing on top of it in the shared feedback line.
    if (message) {
      const error = errors.get(email)!;
      error.textContent = '';
      error.classList.remove('is-visible');
      email.setCustomValidity('');
      email.setAttribute('aria-invalid', 'false');
    }
  };
  const matchesAddress = (address: string): boolean => email.value.trim().toLowerCase() === address.trim().toLowerCase();
  const stopPolling = (): void => {
    if (pollTimer) { clearInterval(pollTimer); pollTimer = 0; }
  };
  const resetVerification = (): void => {
    linkSentFor = '';
    verifiedFor = '';
    verificationExpiresAt = 0;
    clearTimeout(expiryTimer);
    stopPolling();
    verifySend.disabled = false;
    delete verifySend.dataset.verified;
    verifySend.textContent = translate('Sahkan');
    setVerifyNote('');
    updateSubmission();
  };
  const markVerified = (address: string, expiresAt: number): void => {
    if (!matchesAddress(address)) return;
    if (expiresAt <= Date.now()) { resetVerification(); return; }
    verifiedFor = address.trim().toLowerCase();
    verificationExpiresAt = expiresAt;
    clearTimeout(expiryTimer);
    expiryTimer = window.setTimeout(resetVerification, Math.max(0, expiresAt - Date.now()));
    stopPolling();
    verifySend.dataset.verified = 'true';
    verifySend.disabled = true;
    verifySend.textContent = translate('Disahkan');
    setVerifyNote('Emel anda telah disahkan.');
    validate(email);
    updateSubmission();
  };
  // The same origin means the confirmation page and this tab can see each
  // other's storage. A poll covers the case where the link was opened on a
  // another device, where no storage event ever arrives here.
  const checkStatus = async (address: string): Promise<boolean> => {
    try {
      const response = await fetch('/api/daftar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'status', emel: address }),
      });
      if (!response.ok) return false;
      const result = await response.json() as { ok?: boolean; verified?: boolean; expiresAt?: number };
      if (!matchesAddress(address)) return false;
      if (result.ok && result.verified) { markVerified(address, result.expiresAt || Date.now() + 12 * 60 * 60 * 1000); return Boolean(verifiedFor); }
      if (result.ok && verifiedFor) resetVerification();
    } catch { /* the poll simply tries again */ }
    return false;
  };
  const startPolling = (address: string): void => {
    stopPolling();
    pollsLeft = 150; // six seconds apart, so a quarter of an hour
    pollTimer = window.setInterval(() => {
      if (pollsLeft-- <= 0) { stopPolling(); return; }
      if (document.hidden) return;
      if (!matchesAddress(address)) { stopPolling(); return; }
      void checkStatus(address);
    }, 6000);
  };
  const requestLink = async (): Promise<void> => {
    if (requestingLink) return;
    const address = email.value.trim();
    if (!validEmail(address)) { validate(email); email.focus(); return; }
    if (!webAppUrl) { setVerifyNote('Pengesahan emel tidak tersedia. Sila cuba lagi nanti.'); return; }
    requestingLink = true;
    verifySend.disabled = true;
    setVerifyNote('Menghantar pautan…');
    try {
      // The address may have been confirmed from another device, so ask before
      // spending one of the hundred daily emails.
      if (await checkStatus(address)) return;
      const response = await fetch('/api/daftar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'pautan', emel: address, bahasa: currentLanguage() }),
      });
      if (response.status === 404) {
        setVerifyNote('Pengesahan emel tidak tersedia. Sila cuba lagi nanti.');
        return;
      }
      const result = await response.json() as { ok?: boolean; code?: string; field?: string; reason?: string };
      if (result.ok) {
        linkSentFor = address;
        setVerifyNote('Pautan pengesahan telah dihantar ke emel anda.');
        // An earlier link may already have been opened, so check before polling.
        if (!await checkStatus(address)) startPolling(address);
        return;
      }
      if (result.code === 'duplicate' && result.field === 'emel') {
        const error = errors.get(email)!;
        email.setAttribute('aria-invalid', 'true');
        error.textContent = translate('Emel ini sudah berdaftar dengan Liga.');
        error.classList.add('is-visible');
        // One message only: the error line takes the note's place under the field.
        setVerifyNote('');
        email.focus();
        return;
      }
      if (result.code === 'verify' && result.reason === 'throttled') {
        setVerifyNote('Sila tunggu sebentar sebelum meminta pautan baharu.');
        return;
      }
      setVerifyNote('Pautan tidak dapat dihantar. Sila cuba lagi.');
    } catch {
      setVerifyNote('Pautan tidak dapat dihantar. Sila cuba lagi.');
    } finally {
      requestingLink = false;
      if (!verifiedFor) verifySend.disabled = false;
    }
  };
  verifySend.addEventListener('click', () => { void requestLink(); });
  fullName.addEventListener('input', () => { fullName.value = sanitizeName(fullName.value); });
  instagram.addEventListener('input', () => { instagram.value = sanitizeInstagram(instagram.value); syncInstagramWarning(); });
  phone.addEventListener('input', () => { phone.value = phone.value.replace(/\D/g, '').slice(0, 15); });
  const tahunValue = form.querySelector<HTMLOutputElement>('#tahun-value')!;
  const syncTahun = (): void => {
    const value = Number(tahun.value);
    tahunValue.textContent = String(value);
    tahun.style.setProperty('--tahun-progress', `${((value - 1) / 9) * 100}%`);
  };
  tahun.addEventListener('input', syncTahun);
  syncTahun();
  email.addEventListener('input', () => {
    email.value = email.value.replace(/\s/g, '');
    const address = email.value.trim();
    // Editing the address drops the state it no longer describes, so the form
    // can never submit an address that was verified under a different spelling.
    if (verifiedFor && !matchesAddress(verifiedFor)) resetVerification();
    else if (!verifiedFor && linkSentFor && !matchesAddress(linkSentFor)) {
      linkSentFor = '';
      stopPolling();
      setVerifyNote('');
    }
  });
  // Leaving the field checks once, so an address confirmed earlier — on a phone,
  // in another browser, days ago — shows as verified without another email.
  email.addEventListener('blur', () => {
    const address = email.value.trim();
    if (verifiedFor || !validEmail(address)) return;
    void checkStatus(address);
  });
  window.addEventListener('storage', event => {
    if (event.key !== 'liga-verified' || !event.newValue) return;
    if (matchesAddress(event.newValue)) void checkStatus(event.newValue);
  });
  // A link opened on a phone only reaches this tab when it is looked at again,
  // so returning to the page asks the server once instead of waiting to submit.
  const recheckOnReturn = (): void => {
    if (document.hidden) return;
    const address = verifiedFor || linkSentFor;
    if (!address || !matchesAddress(address)) return;
    void checkStatus(address);
  };
  document.addEventListener('visibilitychange', recheckOnReturn);
  window.addEventListener('focus', recheckOnReturn);
  // The confirmation page returns here with the address, so a link opened on a
  // phone still lands on a form that already knows the address is proven.
  const returned = new URLSearchParams(location.search).get('emel');
  if (returned && validEmail(returned.trim())) {
    email.value = returned.trim();
    history.replaceState(null, '', location.pathname + location.hash);
    void checkStatus(returned.trim());
  }
  controls.forEach(control => control.addEventListener('blur', () => validate(control)));
  const dialog = document.querySelector<HTMLDialogElement>('#registration-dialog')!;
  const dialogLabel = dialog.querySelector<HTMLElement>('#submission-label')!;
  const headingEl = dialog.querySelector<HTMLElement>('#submission-heading')!;
  const messageEl = dialog.querySelector<HTMLElement>('#submission-message')!;
  const closeButton = dialog.querySelector<HTMLButtonElement>('#dialog-close')!;
  const submitButton = form.querySelector<HTMLButtonElement>('button[type="submit"]')!;
  const submissionIssue = form.querySelector<HTMLElement>('#submission-issue')!;
  updateSubmission = (): void => {
    const blocker = controls.find(control => {
      if (control.disabled) return false;
      if (control instanceof HTMLInputElement && control.type === 'checkbox') return control.required && !control.checked;
      if (control.required && !control.value.trim()) return true;
      if (!control.value.trim()) return false;
      if (control === fullName && !validName(control.value)) return true;
      if (control === email && !validEmail(control.value)) return true;
      if (control === phone && !/^\d{6,15}$/.test(combinedPhone())) return true;
      const validity = control.validity;
      // Ignore old custom errors; native constraints plus the checks above
      // describe the current value without displaying every inline error.
      return validity.typeMismatch || validity.patternMismatch || validity.tooLong || validity.tooShort
        || validity.rangeUnderflow || validity.rangeOverflow || validity.stepMismatch || validity.badInput;
    });
    const verified = Boolean(verifiedFor && matchesAddress(verifiedFor) && verificationExpiresAt > Date.now());
    const issue = verified ? '' : translate('Emel belum disahkan.');
    submitButton.disabled = submitting || Boolean(blocker) || !verified;
    if (submissionIssue.textContent !== issue) submissionIssue.textContent = issue;
  };
  let focusAfterClose: HTMLElement | null = null;
  const showStatus = (kind: 'success' | 'error', heading: string, message: string): void => {
    dialog.dataset.kind = kind;
    dialogLabel.textContent = translate(kind === 'success' ? 'Berjaya' : 'Ralat');
    headingEl.textContent = translate(heading);
    messageEl.textContent = translate(message);
    if (!dialog.open) dialog.showModal();
    headingEl.focus();
  };
  closeButton.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
  dialog.addEventListener('close', () => {
    const target = focusAfterClose;
    focusAfterClose = null;
    target?.focus();
  });

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (submitting) return;
    const invalid = controls.filter(control => control !== phone ? !validate(control) : !validatePhone());
    if (invalid.length) { invalid[0].focus(); return; }
    if (!webAppUrl) {
      showStatus('error', 'Permohonan tidak dapat dihantar.', 'Penghantaran belum disambungkan. Tiada maklumat dihantar atau disimpan.');
      return;
    }
    if (!verifiedFor) {
      // The link may have been opened while this tab was in the background, so
      // ask the server once before sending the visitor back to the email.
      if (!await checkStatus(email.value.trim())) {
        setVerifyNote('Sahkan emel anda melalui pautan dalam emel, kemudian tekan Hantar semula.');
        verifySend.focus();
        return;
      }
    }
    const payload = {
      nama: fullName.value.trim(),
      emel: email.value.trim(),
      telefon: combinedPhone(),
      instagram: instagram.value.trim(),
      tempat: address.value.trim(),
      institusi: institutionSelect.value === 'other'
        ? otherInstitutionInput.value.trim()
        : institutionSelect.options[institutionSelect.selectedIndex].text.replace(/\s*\([^)]*\)\s*$/, '').trim(),
      akronim: institutionSelect.value === 'other' ? institutionAcronym.value.trim() : institutionSelect.value,
      cawangan: campusInput.value.trim(),
      fakulti: faculty.value.trim(),
      kursus: course.value.trim(),
      peringkat: level.value.trim(),
      tahun: tahun.value.trim(),
      status: status.value.trim(),
      memulakan: startMovement.value.trim(),
      penglibatan: involvement.value === 'yes' ? organization.value.trim() : 'Tidak',
      pengalaman: leadership.value.trim(),
      motivasi: motivation.value.trim(),
      kepakaran: contribution.value.trim(),
    };
    const finish = (): void => {
      form.reset();
      syncStatus();
      syncInvolvement();
      syncInstitution();
      resetVerification();
    };
    submitting = true;
    updateSubmission();
    try {
      // The same-origin Pages Function reads the Apps Script JSON for us, which
      // is what lets a duplicate or an unverified address be reported instead
      // of silently succeeding. Without it there is no readable answer, so the
      // form now fails loudly rather than sending a blind opaque POST.
      const response = await fetch('/api/daftar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (response.status === 404) {
        showStatus('error', 'Permohonan tidak dapat dihantar.', 'Sistem sementara tidak boleh menerima permohonan. Sila cuba lagi nanti.');
        return;
      }
      const result = await response.json() as { ok?: boolean; code?: string; field?: string; reason?: string };
      if (result.ok) {
        showStatus('success', 'Tahniah, selamat datang ke gerakan!', 'Anda kini ahli Liga Mahasiswa Malaysia. Bersama, kita memperjuangkan perubahan.');
        finish();
      } else if (result.code === 'duplicate' && result.field === 'emel') {
        focusAfterClose = email;
        showStatus('error', 'Pendaftaran tidak dapat diterima.', 'Emel ini sudah berdaftar dengan Liga.');
      } else if (result.code === 'duplicate' && result.field === 'telefon') {
        focusAfterClose = phone;
        showStatus('error', 'Pendaftaran tidak dapat diterima.', 'Nombor telefon ini sudah berdaftar dengan Liga.');
      } else if (result.code === 'verify') {
        resetVerification();
        setVerifyNote(result.reason === 'unverified'
          ? 'Sahkan emel anda melalui pautan dalam emel, kemudian tekan Hantar semula.'
          : 'Pengesahan emel tidak berjaya.');
        focusAfterClose = verifySend;
        showStatus('error', 'Pengesahan emel tidak berjaya.', 'Sahkan emel anda melalui pautan dalam emel, kemudian tekan Hantar semula.');
      } else {
        showStatus('error', 'Permohonan tidak dapat dihantar.', 'Sistem sementara tidak boleh menerima permohonan. Sila cuba lagi nanti.');
      }
    } catch {
      showStatus('error', 'Permohonan tidak dapat dihantar.', 'Sistem sementara tidak boleh menerima permohonan. Sila cuba lagi nanti.');
    } finally {
      submitting = false;
      updateSubmission();
    }
  });
  form.addEventListener('input', event => {
    const control = event.target;
    if (control instanceof HTMLInputElement || control instanceof HTMLTextAreaElement || control instanceof HTMLSelectElement) {
      if (control.getAttribute('aria-invalid') === 'true') validate(control);
      else control.setCustomValidity('');
    }
    updateSubmission();
  });
  form.addEventListener('change', () => { controls.filter(control => control.disabled).forEach(validate); updateSubmission(); });
  window.addEventListener('liga:preferences', () => { controls.filter(control => control.getAttribute('aria-invalid') === 'true').forEach(validate); updateSubmission(); });
  form.addEventListener('reset', () => { queueMicrotask(updateSubmission); });
  updateSubmission();
}
