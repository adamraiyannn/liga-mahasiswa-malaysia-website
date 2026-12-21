// Run the user-gesture copy synchronously first. Some embedded/mobile browsers
// expose navigator.clipboard but reject its async permission path.
export async function copyMemberEmail(text: string, owner: HTMLElement): Promise<void> {
  if (typeof document.execCommand === 'function') {
    const input = document.createElement('textarea');
    input.value = text;
    input.readOnly = true;
    input.tabIndex = -1;
    input.setAttribute('aria-hidden', 'true');
    input.style.cssText = 'position:fixed;left:0;top:0;width:1px;height:1px;padding:0;border:0;opacity:0;pointer-events:none;font-size:16px';
    const focused = document.activeElement as HTMLElement | null;
    (owner.closest('dialog') || document.body).append(input);
    let copied = false;
    try {
      input.focus({ preventScroll: true });
      input.select();
      input.setSelectionRange(0, text.length);
      copied = document.execCommand('copy');
    } catch { /* Try the modern API if the browser lacks the gesture path. */ }
    finally {
      input.remove();
      window.getSelection()?.removeAllRanges();
      focused?.focus({ preventScroll: true });
    }
    if (copied) return;
  }
  if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable');
  await navigator.clipboard.writeText(text);
}
