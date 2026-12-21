const introKey = 'liga-intro-seen';

export function hasSeenIntro(): boolean {
  try { return sessionStorage.getItem(introKey) === '1'; }
  catch {
    try { return Boolean(document.referrer) && new URL(document.referrer).origin === location.origin; }
    catch { return false; }
  }
}

export function markIntroSeen(): void {
  try { sessionStorage.setItem(introKey, '1'); } catch { /* Navigation still works without storage. */ }
}
