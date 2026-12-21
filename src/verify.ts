import { translate } from './preferences';

export const verifyMarkup = `<div class="verify-intro" role="status" aria-live="polite" aria-atomic="true"><h1 class="route-title" id="verify-title">Mengesahkan pautan.</h1><p id="verify-message">Sila tunggu sebentar.</p></div>`;

export const verifyShellMarkup = `<header class="site-header verification-header"><span class="liga-wordmark" translate="no">LIGA</span></header><main class="route-main section-wrap verification-main" id="route-main"><div class="verification-panel">${verifyMarkup}</div></main>`;

// The emailed link lands here. The token is checked with a POST so a mail
// scanner that only fetches the HTML cannot spend it, and a successful check
// leaves the address stamped for the form — even in another tab or browser.
export function setupVerify(): void {
  const title = document.querySelector<HTMLElement>('#verify-title');
  const message = document.querySelector<HTMLElement>('#verify-message');
  if (!title || !message) return;

  const done = (heading: string, body: string): void => {
    title.textContent = translate(heading);
    message.textContent = translate(body);
  };

  const token = new URLSearchParams(location.search).get('t') || '';
  if (!token) {
    done('Pautan tidak sah.', 'Pautan ini telah digunakan atau tamat tempoh. Minta pautan baharu dalam borang pendaftaran.');
    return;
  }

  void (async () => {
    try {
      const response = await fetch('/api/daftar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'sahkan', token }),
      });
      const result = await response.json() as { ok?: boolean; emel?: string; reason?: string };
      if (response.ok && result.ok && result.emel) {
        // The form tab listens for this, so its button flips to "Disahkan"
        // without waiting for the next status poll.
        try { localStorage.setItem('liga-verified', result.emel); } catch { /* storage is optional */ }
        done('Emel disahkan.', 'Anda boleh meneruskan pendaftaran dalam tab borang.');
        return;
      }
      done('Pautan tidak sah.', 'Pautan ini telah digunakan atau tamat tempoh. Minta pautan baharu dalam borang pendaftaran.');
    } catch {
      done('Pautan tidak dapat disahkan.', 'Sambungan terganggu. Buka pautan ini sekali lagi.');
    }
  })();
}
