// The email landing page needs no chapter data, form controls or QR library.
import { verifyShellMarkup, setupVerify } from './verify';
import { setupPreferences } from './preferences';
import { siteMarkup } from './site-path';

document.querySelector('#route-shell')!.innerHTML = siteMarkup(verifyShellMarkup);
setupPreferences();
setupVerify();
