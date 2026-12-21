import { aksiCategories, type AksiPair } from './aksi-data';
import { escapeHtml } from './committee-markup';
import { backgroundFor } from './backgrounds';
import { sitePath } from './site-path';
import { originalEnglish } from './site-content';

const copy = (pair: AksiPair): string => `translate="no" data-copy-plain data-title-my="${escapeHtml(pair[0])}" data-title-en="${escapeHtml(pair[1])}" data-title-en-original="${escapeHtml(originalEnglish(pair[0]))}"`;
const activities = aksiCategories.flatMap(category => category.items.map(activity => ({ ...activity, category: category.title })));

// Shuffle once, then retain a navigable history instead of drawing random
// activities on every click. Every activity appears once before wrapping.
export function aksiOrder(length: number, random: () => number = Math.random): number[] {
  const order = Array.from({ length }, (_, index) => index);
  for (let index = length - 1; index > 0; index--) {
    const other = Math.floor(random() * (index + 1));
    [order[index], order[other]] = [order[other], order[index]];
  }
  return order;
}

export function aksiMarkup(): string {
  const photos = ['landing-aksi', 'aksi-demonstrasi-photo', 'aksi-kempen-photo', 'aksi-awam-photo', 'aksi-intelektualisme-photo'];
  return `<div class="aksi-backgrounds" aria-hidden="true">${photos.map((slot, index) => `<img class="aksi-background${index === 0 ? ' is-current' : ''}" src="${escapeHtml(sitePath(backgroundFor(slot)))}" alt="" decoding="async" />`).join('')}</div>
    <h2 id="aksi-heading" ${copy(['Aksi Liga.', 'Liga in Action.'])}>Aksi Liga.</h2>
    <div class="aksi-carousel" role="region" aria-roledescription="carousel" aria-labelledby="aksi-heading" tabindex="0">
      <div class="aksi-stage" aria-live="polite" aria-atomic="true">
        ${activities.map((activity, index) => `<article class="aksi-slide${index === 0 ? ' is-current' : ''}" aria-hidden="${index !== 0}"${index ? ' inert' : ''}>
          <p class="aksi-category" ${copy(activity.category)}>${escapeHtml(activity.category[0])}</p>
          <h3 ${copy(activity.title)}>${escapeHtml(activity.title[0])}</h3>
          <p class="aksi-description" ${copy(activity.text)}>${escapeHtml(activity.text[0])}</p>
        </article>`).join('')}
      </div>
      <button type="button" data-aksi-prev aria-label="Aktiviti sebelumnya"><svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="3" stroke-linejoin="round" aria-hidden="true"><path d="m7 12 9-6v12Z"/></svg></button>
      <button type="button" data-aksi-next aria-label="Aktiviti seterusnya"><svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="3" stroke-linejoin="round" aria-hidden="true"><path d="m17 12-9-6v12Z"/></svg></button>
    </div>`;
}

export function setupAksi(onLayout: () => void = () => {}): void {
  const section = document.querySelector<HTMLElement>('#aksi');
  if (!section) return;
  const carousel = section.querySelector<HTMLElement>('.aksi-carousel')!;
  const slides = Array.from(section.querySelectorAll<HTMLElement>('.aksi-slide'));
  const previous = section.querySelector<HTMLButtonElement>('[data-aksi-prev]')!;
  const next = section.querySelector<HTMLButtonElement>('[data-aksi-next]')!;
  const stage = section.querySelector<HTMLElement>('.aksi-stage')!;
  const backgrounds = Array.from(section.querySelectorAll<HTMLElement>('.aksi-background'));
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const order = aksiOrder(slides.length);
  let current = 0;
  const render = (): void => {
    slides.forEach((slide, index) => {
      const active = index === order[current];
      slide.classList.toggle('is-current', active);
      slide.setAttribute('aria-hidden', String(!active));
      slide.inert = !active;
    });
    // A reserved photo sequence follows carousel positions, not categories.
    // This keeps previous/next reversible and avoids repeating the same wash
    // on successive activities, without borrowing another section's images.
    backgrounds.forEach((photo, index) => photo.classList.toggle('is-current', index === current % backgrounds.length));
    const english = document.documentElement.lang === 'en';
    previous.setAttribute('aria-label', english ? 'Previous activity' : 'Aktiviti sebelumnya');
    next.setAttribute('aria-label', english ? 'Next activity' : 'Aktiviti seterusnya');
    carousel.setAttribute('aria-roledescription', english ? 'carousel' : 'karusel');
    onLayout();
  };
  const turn = (direction: number): void => {
    slides.forEach(slide => slide.getAnimations().forEach(animation => animation.cancel()));
    stage.getAnimations().forEach(animation => animation.cancel());
    stage.style.removeProperty('transform');
    current = (current + direction + order.length) % order.length;
    render();
    if (!reducedMotion.matches) {
      slides[order[current]].animate([
        { opacity: 0, transform: `translateX(${direction * 32}px)` },
        { opacity: 1, transform: 'translateX(0)' },
      ], { duration: 360, easing: 'cubic-bezier(.22,1,.36,1)' });
    }
  };
  previous.addEventListener('click', () => turn(-1));
  next.addEventListener('click', () => turn(1));
  carousel.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    turn(event.key === 'ArrowRight' ? 1 : -1);
  });
  let gesture: { id: number; x: number; y: number; dx: number; horizontal: boolean } | undefined;
  stage.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    gesture = { id: event.pointerId, x: event.clientX, y: event.clientY, dx: 0, horizontal: false };
    stage.setPointerCapture(event.pointerId);
  });
  stage.addEventListener('pointermove', event => {
    if (!gesture || gesture.id !== event.pointerId) return;
    const dx = event.clientX - gesture.x;
    const dy = event.clientY - gesture.y;
    if (!gesture.horizontal && Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) {
      gesture = undefined;
      return;
    }
    if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.2) gesture.horizontal = true;
    if (!gesture.horizontal) return;
    gesture.dx = dx;
    stage.classList.add('is-dragging');
    if (!reducedMotion.matches) stage.style.transform = `translateX(${Math.max(-64, Math.min(64, dx * .3))}px)`;
  });
  const finish = (event: PointerEvent): void => {
    if (!gesture || gesture.id !== event.pointerId) return;
    const completed = gesture;
    gesture = undefined;
    stage.classList.remove('is-dragging');
    stage.style.removeProperty('transform');
    if (stage.hasPointerCapture(event.pointerId)) stage.releasePointerCapture(event.pointerId);
    if (event.type === 'pointerup' && completed.horizontal && Math.abs(completed.dx) >= 44) {
      turn(completed.dx < 0 ? 1 : -1);
    } else if (completed.horizontal && !reducedMotion.matches) {
      stage.animate([{ transform: `translateX(${Math.max(-64, Math.min(64, completed.dx * .3))}px)` }, { transform: 'translateX(0)' }], { duration: 200, easing: 'ease-out' });
    }
  };
  stage.addEventListener('pointerup', finish);
  stage.addEventListener('pointercancel', finish);
  stage.addEventListener('lostpointercapture', finish);
  reducedMotion.addEventListener('change', () => {
    if (reducedMotion.matches) {
      slides.forEach(slide => slide.getAnimations().forEach(animation => animation.cancel()));
      stage.getAnimations().forEach(animation => animation.cancel());
      stage.style.removeProperty('transform');
    }
  });
  window.addEventListener('liga:preferences', render);
  render();
}
