import './member-count.css';

export function setupMemberCount(): void {
  const section = document.querySelector<HTMLElement>('#bilangan-ahli');
  if (!section) return;
  const number = section.querySelector<HTMLElement>('[data-member-total]')!;
  const status = section.querySelector<HTMLElement>('[data-count-status]')!;
  const retry = section.querySelector<HTMLButtonElement>('[data-count-retry]')!;
  let total: number | undefined;
  let failed = false;
  let busy = false;
  let started = false;
  let timer: ReturnType<typeof setInterval> | undefined;
  const render = (): void => {
    const english = document.documentElement.lang === 'en';
    number.textContent = total === undefined ? '—' : new Intl.NumberFormat(english ? 'en-MY' : 'ms-MY').format(total);
    status.textContent = total !== undefined ? '' : failed
      ? english ? 'Member count is temporarily unavailable.' : 'Bilangan ahli tidak tersedia buat sementara waktu.'
      : english ? 'Loading member count…' : 'Memuatkan bilangan ahli…';
    retry.textContent = english ? 'Try again' : 'Cuba lagi';
    retry.hidden = !failed;
    section.setAttribute('aria-busy', String(busy));
  };
  const load = async (): Promise<void> => {
    if (busy) return;
    busy = true;
    failed = false;
    render();
    try {
      const response = await fetch('/api/statistik', { signal: AbortSignal.timeout(10000) });
      const data = await response.json() as { ok: boolean; total?: number };
      if (!response.ok || !data.ok || !Number.isSafeInteger(data.total) || data.total! < 0) throw new Error('Invalid count');
      total = data.total;
    } catch { failed = true; }
    busy = false;
    render();
  };
  retry.addEventListener('click', () => { void load(); });
  window.addEventListener('liga:preferences', render);
  render();
  const start = (): void => {
    started = true;
    clearInterval(timer);
    void load();
    timer = setInterval(() => { if (!document.hidden) void load(); }, 60000);
  };
  const observer = new IntersectionObserver(entries => {
    if (!entries.some(entry => entry.isIntersecting)) return;
    observer.disconnect();
    start();
  }, { rootMargin: '200px' });
  observer.observe(section);
  document.addEventListener('visibilitychange', () => { if (started && !document.hidden) void load(); });
  window.addEventListener('pagehide', () => { observer.disconnect(); clearInterval(timer); });
  window.addEventListener('pageshow', event => { if (event.persisted && started) start(); });
}
