import { escapeHtml } from './committee-markup';

const my = `Saya bersetuju dengan <a href="/terms-and-conditions/" target="_blank" rel="noopener noreferrer">Terma dan Syarat</a> serta telah membaca <a href="/privacy-policy/" target="_blank" rel="noopener noreferrer">Dasar Privasi</a>.`;
const en = `I agree to the <a href="/terms-and-conditions/" target="_blank" rel="noopener noreferrer">Terms and Conditions</a> and acknowledge the <a href="/privacy-policy/" target="_blank" rel="noopener noreferrer">Privacy Policy</a>.`;

// Only replace the label text on language changes, never the checkbox/state.
export const registrationNotice = `<div class="form-field registration-consent"><div class="consent-row"><input id="consent" name="consent" type="checkbox" required /><label for="consent"><span translate="no" data-title-my="${escapeHtml(my)}" data-title-en="${escapeHtml(en)}">${my}</span></label></div></div>`;
