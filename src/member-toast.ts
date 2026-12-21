let activeToast: HTMLElement | undefined;
let dismissTimer: number | undefined;

export function showMemberToast(message: string, owner: HTMLElement): void {
  window.clearTimeout(dismissTimer);
  activeToast?.remove();
  const toast = document.createElement('div');
  toast.className = 'member-copy-toast';
  toast.setAttribute('role', 'status');
  toast.setAttribute('aria-live', 'polite');
  toast.setAttribute('aria-atomic', 'true');
  toast.setAttribute('translate', 'no');
  // A body toast would sit underneath the native dialog's top layer.
  (owner.closest('dialog') || document.body).append(toast);
  activeToast = toast;
  requestAnimationFrame(() => {
    if (activeToast === toast) toast.textContent = message;
  });
  dismissTimer = window.setTimeout(() => {
    toast.remove();
    if (activeToast === toast) activeToast = undefined;
  }, 2800);
}
