import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { setupPreferences } from './preferences';
import { markIntroSeen } from './visit';
import { sitePath } from './site-path';
import { setupAksi } from './aksi';
import './aksi.css';
import { setupMemberCount } from './member-count';
import { setupCommitteeGallery, watchCommittee, refreshHomeCommittee } from './live-committee';

gsap.registerPlugin(ScrollTrigger);

function get<T extends HTMLElement>(selector: string): T {
  const element = document.querySelector<T>(selector);
  if (!element) throw new Error(`Missing landing-page element: ${selector}`);
  return element;
}

const root = document.documentElement;
const shell = get('#site-shell');
shell.inert = false;
const gate = get('#intro-gate');
const fallback = get<HTMLButtonElement>('#intro-continue');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let introObserver: MutationObserver | undefined;
let fallbackTimer: ReturnType<typeof setTimeout> | undefined;
let entrance: gsap.core.Timeline | undefined;
let opening = false;
let landingReady = false;
let scrollContext: gsap.Context | undefined;
let responsiveMotion: gsap.MatchMedia | undefined;
let rolodexTween: gsap.core.Tween | undefined;
let pendingHash = location.hash;
const playOnEntry = false;

history.scrollRestoration = 'manual';
window.scrollTo({ top: 0, behavior: 'instant' });

// The faces move around a real CSS 3D axis. Descriptions and keyboard controls
// remain ordinary semantic HTML, independent of that visual treatment.
const rotor = get('#rolodex-rotor');
const faces = Array.from(document.querySelectorAll<HTMLElement>('.rolodex-face'));
const principleTabs = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-principle]'));
const panels = Array.from(document.querySelectorAll<HTMLElement>('.principle-panel'));
let currentPrinciple = 0;

function updatePrinciple(index: number, animate = true): void {
  index = Math.max(0, Math.min(panels.length - 1, index));
  const changed = index !== currentPrinciple;
  principleTabs.forEach((button, i) => {
    button.setAttribute('aria-selected', String(i === index));
    button.tabIndex = i === index ? 0 : -1;
  });
  panels.forEach((panel, i) => { panel.hidden = i !== index; });
  faces.forEach((face, i) => face.classList.toggle('is-current', i === index));
  document.querySelectorAll<HTMLElement>('.teras-background').forEach((background, i) => background.classList.toggle('is-current', i === index));
  currentPrinciple = index;
  if (changed && animate && !reducedMotion.matches) {
    gsap.fromTo(panels[index], { opacity: 0 }, { opacity: 1, duration: 0.2, overwrite: true });
  }
}

function choosePrinciple(index: number, keyboard: boolean): void {
  updatePrinciple(index, !keyboard);
  // Keep the scroll trigger live: after a manual choice the next scroll
  // resumes the full Keadilan, Intelektualisme, Autonomi sequence.
  gsap.to(rotor, { rotationX: index * 60, duration: keyboard || reducedMotion.matches ? 0 : 0.65, ease: 'power3.inOut', overwrite: 'auto' });
}

principleTabs.forEach((button, i) => {
  button.querySelector('span')?.setAttribute('data-number', String(i + 1).padStart(2, '0'));
  button.addEventListener('click', event => choosePrinciple(i, event.detail === 0));
  button.addEventListener('keydown', event => {
    let next: number | undefined;
    if (event.key === 'ArrowDown' || event.key === 'ArrowRight') next = (i + 1) % panels.length;
    if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') next = (i + panels.length - 1) % panels.length;
    if (event.key === 'Home') next = 0;
    if (event.key === 'End') next = panels.length - 1;
    if (next !== undefined) { event.preventDefault(); principleTabs[next].focus({ preventScroll: true }); choosePrinciple(next, true); }
  });
});
updatePrinciple(0, false);

// Credentials live exclusively on the server. Poll the official API adapter;
// an explicitly labelled snapshot is used only when it is not connected.
type MediaPost = { id: string; account: string; date: string; image: string; url: string; alt: string };
type MediaFeed = { mode: string; checkedAt: string; posts: MediaPost[] };

class MediaCarousel {
  private region = get('#media-carousel');
  private stage = get('#media-slides');
  private pagination = get('#media-pagination');
  private previous = get<HTMLButtonElement>('#media-prev');
  private next = get<HTMLButtonElement>('#media-next');
  private slides: HTMLElement[] = [];
  private pages: HTMLButtonElement[] = [];
  private posts: MediaPost[] = [];
  private index = 0;
  private drag: { id: number; x: number; y: number; time: number; moved: boolean } | undefined;
  private displacement = 0;
  private suppressClickUntil = 0;
  private observer: ResizeObserver;
  private loading = false;
  private refreshTimer: ReturnType<typeof setInterval> | undefined;

  constructor() {
    this.previous.disabled = true;
    this.next.disabled = true;
    this.previous.addEventListener('click', event => this.select(this.index - 1, event.detail === 0));
    this.next.addEventListener('click', event => this.select(this.index + 1, event.detail === 0));
    this.region.addEventListener('keydown', event => {
      if (!this.posts.length) return;
      if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
        event.preventDefault(); this.select(this.index + (event.key === 'ArrowRight' ? 1 : -1), true);
      } else if (event.key === 'Home' || event.key === 'End') {
        event.preventDefault(); this.select(event.key === 'Home' ? 0 : this.posts.length - 1, true);
      }
    });
    this.region.addEventListener('pointerdown', event => {
      if (!this.posts.length || this.drag || (event.pointerType === 'mouse' && event.button !== 0)) return;
      this.region.classList.remove('keyboard-navigation');
      this.drag = { id: event.pointerId, x: event.clientX, y: event.clientY, time: performance.now(), moved: false };
    });
    this.region.addEventListener('pointermove', event => {
      const drag = this.drag;
      if (!drag || drag.id !== event.pointerId) return;
      const x = event.clientX - drag.x;
      const y = event.clientY - drag.y;
      if (!drag.moved && Math.abs(x) > 9 && Math.abs(x) > Math.abs(y)) {
        drag.moved = true;
        this.region.setPointerCapture(event.pointerId);
        this.region.classList.add('is-dragging');
      }
      if (drag.moved) {
        event.preventDefault(); this.displacement = x * 0.55; this.layout();
      }
    });
    this.region.addEventListener('pointerup', event => {
      const drag = this.drag;
      if (!drag || drag.id !== event.pointerId) return;
      const distance = event.clientX - drag.x;
      const velocity = Math.abs(distance) / Math.max(1, performance.now() - drag.time);
      this.drag = undefined;
      this.displacement = 0;
      this.region.classList.remove('is-dragging');
      if (this.region.hasPointerCapture(event.pointerId)) this.region.releasePointerCapture(event.pointerId);
      if (drag.moved) {
        this.suppressClickUntil = performance.now() + 350;
        if (Math.abs(distance) > 55 || velocity > 0.4) this.select(this.index + (distance < 0 ? 1 : -1));
        else this.layout();
      }
    });
    this.region.addEventListener('pointercancel', () => {
      this.drag = undefined; this.displacement = 0; this.region.classList.remove('is-dragging'); this.layout();
    });
    this.region.addEventListener('dragstart', event => event.preventDefault());
    this.observer = new ResizeObserver(() => this.layout());
    this.observer.observe(this.region);
    void this.load();
    this.start();
    document.addEventListener('visibilitychange', () => { if (!document.hidden) void this.load(); });
    window.addEventListener('pagehide', () => clearInterval(this.refreshTimer));
    window.addEventListener('pageshow', event => { if (event.persisted) this.start(); });
  }

  private start(): void {
    clearInterval(this.refreshTimer);
    this.refreshTimer = setInterval(() => { if (!document.hidden && landingReady) void this.load(); }, 60000);
  }

  async load(): Promise<void> {
    if (this.loading) return;
    this.loading = true;
    try {
      let feed: MediaFeed;
      try {
        const response = await fetch(sitePath('/api/instagram'), { cache: 'no-store', signal: AbortSignal.timeout(12000) });
        if (!response.ok) throw new Error('Instagram API unavailable');
        feed = await response.json() as MediaFeed;
      } catch {
        if (this.posts.length && this.region.dataset.source === 'instagram-api') {
          get('#media-feed-state').textContent = 'Kemas kini tergendala. Hantaran terakhir dipaparkan.';
          return;
        }
        const response = await fetch(sitePath('/media/instagram/posts.json'), { cache: 'no-store' });
        if (!response.ok) throw new Error('Instagram snapshot unavailable');
        feed = await response.json() as MediaFeed;
      }
      if (!Array.isArray(feed.posts) || !feed.posts.length) throw new Error('Instagram snapshot empty');
      const posts = feed.posts.filter(post => typeof post.image === 'string' && (post.image.startsWith('/media/instagram/') || /^https:\/\/[\w.-]+\.(?:cdninstagram\.com|fbcdn\.net)\//.test(post.image)) && /^https:\/\/www\.instagram\.com\//.test(post.url) && !Number.isNaN(Date.parse(post.date))).slice(0, 10);
      if (!posts.length) throw new Error('Instagram feed invalid');
      get('#media-feed-state').textContent = feed.mode === 'instagram-api'
        ? `${posts.length} hantaran terkini · Dikemas kini secara automatik`
        : feed.mode === 'public-profile-snapshot' ? `10 hantaran · Profil awam · ${feed.checkedAt.slice(0, 10)} · Semakan setiap jam` : '';
      this.region.dataset.source = feed.mode;
      this.region.dataset.checkedAt = feed.checkedAt;
      if (JSON.stringify(posts) === JSON.stringify(this.posts)) return;
      // Never remove the link a keyboard user is currently reading.
      if (this.posts.length && (this.region.contains(document.activeElement) || this.pagination.contains(document.activeElement) || this.drag)) return;
      const selectedId = this.posts[this.index]?.id;
      this.posts = posts;
      this.stage.replaceChildren();
      this.pagination.replaceChildren();
      this.slides = []; this.pages = [];
      this.posts.forEach((post, index) => {
        const article = document.createElement('article');
        article.className = 'media-slide';
        article.setAttribute('aria-roledescription', 'slaid');
        article.setAttribute('aria-label', `${index + 1} daripada ${this.posts.length}`);
        const link = document.createElement('a');
        link.href = post.url; link.target = '_blank'; link.rel = 'noopener noreferrer';
        link.setAttribute('aria-label', `Lihat hantaran ${post.account}, ${this.date(post.date)}, di Instagram`);
        const image = document.createElement('img');
        image.alt = post.alt; image.loading = 'lazy'; image.decoding = 'async';
        image.addEventListener('load', () => this.layout());
        image.src = sitePath(post.image);
        link.append(image);
        link.addEventListener('click', event => {
          if (performance.now() < this.suppressClickUntil) { event.preventDefault(); return; }
          if (this.index !== index) { event.preventDefault(); this.select(index, event.detail === 0); }
        });
        const meta = document.createElement('div'); meta.className = 'post-meta';
        const date = document.createElement('time'); date.dateTime = post.date; date.textContent = this.date(post.date);
        meta.append(date); article.append(link, meta); this.stage.append(article); this.slides.push(article);
        const page = document.createElement('button'); page.type = 'button'; page.textContent = String(index + 1).padStart(2, '0');
        page.setAttribute('aria-label', `Hantaran ${page.textContent}`);
        page.addEventListener('click', event => this.select(index, event.detail === 0));
        this.pagination.append(page); this.pages.push(page);
      });
      this.region.setAttribute('aria-busy', 'false');
      this.region.dataset.source = feed.mode;
      this.region.dataset.checkedAt = feed.checkedAt;
      this.previous.disabled = this.posts.length < 2;
      this.next.disabled = this.posts.length < 2;
      this.select(Math.max(0, this.posts.findIndex(post => post.id === selectedId)));
    } catch {
      if (!this.posts.length) this.stage.replaceChildren();
      this.region.setAttribute('aria-busy', 'false');
      const message = get('#media-status'); message.hidden = false; message.textContent = 'Hantaran tidak dapat dimuatkan. Lihat di Instagram.';
      get('#media-feed-state').textContent = 'Instagram tidak tersedia buat masa ini.';
    } finally {
      this.loading = false;
    }
  }

  private date(value: string): string {
    return new Intl.DateTimeFormat('ms-MY', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(value.includes('T') ? value : `${value}T12:00:00`));
  }

  select(index: number, keyboard = false): void {
    if (!this.posts.length) return;
    this.index = (index + this.posts.length) % this.posts.length;
    this.region.classList.toggle('keyboard-navigation', keyboard);
    this.pages.forEach((page, i) => page.setAttribute('aria-pressed', String(i === this.index)));
    const post = this.posts[this.index];
    get('#media-announcement').textContent = `Hantaran ${this.index + 1} daripada ${this.posts.length}. ${post.account}, ${this.date(post.date)}.`;
    this.layout();
  }

  layout(): void {
    if (!this.slides.length) return;
    const count = this.slides.length;
    const ratios = this.slides.map(slide => {
      const image = slide.querySelector('img')!;
      return image.naturalWidth && image.naturalHeight ? image.naturalWidth / image.naturalHeight : 4 / 5;
    });
    // One shared height, sized so even the widest post fits on a phone.
    // Preserve intrinsic proportions rather than letterboxing or cropping.
    const height = Math.min(440, innerHeight * .52, Math.min(560, this.region.clientWidth * .76) / Math.max(...ratios));
    this.region.style.setProperty('--media-image-height', `${height}px`);
    this.slides.forEach((slide, index) => { slide.style.width = `${height * ratios[index]}px`; });
    const width = height * ratios[this.index];
    const spacing = Math.min(width * (innerWidth <= 600 ? 0.62 : 0.8), 350);
    this.slides.forEach((slide, i) => {
      const relative = ((i - this.index + count + Math.floor(count / 2)) % count) - Math.floor(count / 2);
      const active = relative === 0;
      const visible = reducedMotion.matches ? active : Math.abs(relative) <= 1;
      const x = relative * spacing + this.displacement;
      const angle = reducedMotion.matches ? 0 : relative * -25;
      // Keep every hit target on the same stacking plane. Negative Z placed
      // side slides behind the stage's hit surface in Chromium.
      slide.style.transform = `translate(-50%,-50%) translate(${x}px,${active ? 0 : 18}px) perspective(1100px) rotateY(${angle}deg) scale(${active ? 1 : 0.86})`;
      slide.style.opacity = visible ? '1' : '0';
      slide.style.visibility = visible ? 'visible' : 'hidden';
      slide.style.pointerEvents = visible ? 'auto' : 'none';
      slide.style.zIndex = String(10 - Math.abs(relative));
      slide.inert = !visible;
      slide.setAttribute('aria-hidden', String(!visible));
      slide.classList.toggle('is-current', active);
      const link = slide.querySelector('a'); if (link) link.tabIndex = active ? 0 : -1;
    });
  }
}

const mediaCarousel = new MediaCarousel();

// Published portraits come from the last complete Drive snapshot.
setupCommitteeGallery(get('#committee-gallery'), true);
watchCommittee(refreshHomeCommittee, () => ScrollTrigger.refresh());

// Depth is created from the actual supplied logo texture on separate Z planes.
// These are CSS 3D objects, not invented/extruded replacement logos.
const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
document.querySelectorAll<HTMLElement>('.branch-card').forEach(card => {
  const object = card.querySelector<HTMLElement>('.logo-object');
  if (!object) return;
  const rotateX = gsap.quickTo(object, 'rotationX', { duration: 0.45, ease: 'power3.out' });
  const rotateY = gsap.quickTo(object, 'rotationY', { duration: 0.45, ease: 'power3.out' });
  card.addEventListener('pointermove', event => {
    if (!finePointer.matches || reducedMotion.matches) return;
    const box = card.getBoundingClientRect();
    rotateX(-((event.clientY - box.top) / box.height - 0.5) * 24);
    rotateY(((event.clientX - box.left) / box.width - 0.5) * 28);
  });
  card.addEventListener('pointerleave', () => { rotateX(0); rotateY(0); });
});

function configureMotion(): void {
  responsiveMotion?.revert();
  scrollContext?.revert();
  rolodexTween = undefined;
  if (reducedMotion.matches) {
    gsap.set('[data-reveal], [data-person], .branch-grid>li', { clearProps: 'opacity,transform' });
    updatePrinciple(currentPrinciple, false);
    mediaCarousel.layout();
    return;
  }
  scrollContext = gsap.context(() => {
    document.querySelectorAll<HTMLElement>('[data-reveal]').forEach(element => {
      gsap.from(element, { y: 28, opacity: 0, duration: 0.75, ease: 'power3.out', scrollTrigger: { trigger: element, start: 'top 90%', once: true } });
    });
    gsap.from('[data-person]', { y: 48, opacity: 0, stagger: 0.07, duration: 0.8, ease: 'power3.out', clearProps: 'transform,opacity', scrollTrigger: { trigger: '.committee-gallery', start: 'top 88%', once: true } });
    gsap.from('.branch-grid>li', { y: 24, opacity: 0, stagger: 0.05, duration: 0.65, ease: 'power3.out', clearProps: 'transform,opacity', scrollTrigger: { trigger: '.branch-grid', start: 'top 88%', once: true } });
  }, shell);

  responsiveMotion = gsap.matchMedia();
  responsiveMotion.add('(prefers-reduced-motion: no-preference)', () => {
    gsap.set(rotor, { rotationX: 0 });
    updatePrinciple(0, false);
    rolodexTween = gsap.to(rotor, {
      rotationX: 120, ease: 'none',
      onUpdate: () => updatePrinciple(Math.round(Number(gsap.getProperty(rotor, 'rotationX')) / 60)),
      scrollTrigger: {
        // Three snap stops inside the chapter hold the stage while the rotor
        // moves Keadilan, Intelektualisme, Autonomi.
        trigger: '#teras', start: 'top top', end: 'bottom bottom',
        pin: false,
        scrub: 0.35, invalidateOnRefresh: true,
      },
    });
    return () => { rolodexTween = undefined; };
  });
}

// The original animation is reused unchanged in an isolated same-origin frame.
// Content remains hidden/inert until its actual completed state, not a timer.
function revealLanding(animate = true): void {
  if (opening) return;
  opening = true;
  introObserver?.disconnect();
  clearTimeout(fallbackTimer);
  shell.hidden = false;
  // Intro and about share one viewport. Reveal the content in place.
  fallback.hidden = true;
  gsap.set('.about-layout', { opacity: 0 });
  gate.inert = true;
  root.classList.add('intro-transition');
  root.classList.remove('intro-pending');
  get('.about-layout').inert = false;
  get('.site-header').inert = false;
  shell.querySelectorAll<HTMLElement>('main>section').forEach(section => { section.inert = false; });
  const complete = (): void => {
    gate.hidden = true;
    gate.querySelector('iframe')?.remove();
    gsap.set('.about-layout, .site-header', { clearProps: 'opacity,transform,visibility' });
    root.classList.remove('intro-transition');
    markIntroSeen();
    shell.inert = false;
    get('.about-layout').style.removeProperty('opacity');
    landingReady = true;
    schedulePhotos();
    configureMotion();
    mediaCarousel.layout();
    ScrollTrigger.refresh();
    if (animate) get('#about-heading').focus({ preventScroll: true });
    const destination = pendingHash ? document.getElementById(pendingHash.slice(1)) : undefined;
    if (destination) {
      const top = destination.getBoundingClientRect().top + window.scrollY;
      window.scrollTo({ top, behavior: reducedMotion.matches ? 'instant' : 'smooth' });
    }
    pendingHash = '';
  };
  if (!animate || reducedMotion.matches) { gsap.set('.about-layout', { opacity: 1 }); complete(); return; }
  entrance = gsap.timeline({ onComplete: complete })
    .to(gate, { opacity: 0, duration: 0.65, ease: 'power2.inOut' }, 0)
    .fromTo('.about-layout', { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.85, ease: 'power3.out' }, 0.3)
    .fromTo('.site-header', { opacity: 0, y: -16 }, { opacity: 1, y: 0, duration: 0.6, ease: 'power3.out' }, 0.45);
}

function attachIntro(frame: HTMLIFrameElement): void {
  opening = false;
  frame.addEventListener('load', () => {
    const doc = frame.contentDocument;
    const replay = doc?.querySelector<HTMLButtonElement>('.replay');
    if (!doc || !replay) { fallback.hidden = false; return; }
    // Host-only labels and scrollbar treatment. No intro source or backup edit.
    replay.style.display = 'none';
    const skip = doc.querySelector('.skip'); if (skip) skip.textContent = 'Langkau intro';
    const style = doc.createElement('style');
    style.textContent = 'html,body{background:transparent!important;color:var(--host-fg,#fff)!important}.intro{isolation:auto}.skip{color:inherit;font-size:16px}button:focus-visible{outline-color:currentColor}html[data-theme="light"] .dot-grid{filter:invert(1)}*{scrollbar-width:none}*::-webkit-scrollbar{display:none!important;width:0!important;height:0!important}';
    doc.head.append(style);
    syncIntroAppearance();
    frame.dataset.ready = 'true';
    const check = (): void => {
      if (!replay.hidden && frame.contentWindow?.getComputedStyle(replay).visibility === 'visible' && !doc.documentElement.classList.contains('is-intro')) revealLanding();
    };
    introObserver?.disconnect();
    introObserver = new MutationObserver(check);
    introObserver.observe(replay, { attributes: true, attributeFilter: ['hidden', 'style'] });
    check();
  });
  frame.addEventListener('error', () => { fallback.hidden = false; });
  clearTimeout(fallbackTimer);
  fallbackTimer = setTimeout(() => { if (!opening) fallback.hidden = false; }, 15000);
}

const initialFrame = get<HTMLIFrameElement>('#intro-frame');
get('.about-layout').inert = true;
get('.site-header').inert = true;
shell.querySelectorAll<HTMLElement>('main>section:not(#apa)').forEach(section => { section.inert = true; });
if (playOnEntry) {
  markIntroSeen();
  attachIntro(initialFrame);
  if (initialFrame.contentDocument?.readyState === 'complete' && initialFrame.contentDocument.querySelector('.replay')) initialFrame.dispatchEvent(new Event('load'));
}
fallback.addEventListener('click', () => revealLanding());

document.querySelectorAll<HTMLAnchorElement>('[data-replay-intro]').forEach(link => { link.href = sitePath('/'); });

// A finite documentary sequence during the intro and reveal. It rests after
// three changes, so no perpetual movement or pause control competes with reading.
const movementImages = Array.from(document.querySelectorAll<HTMLElement>('.movement-slideshow img'));
let photoIndex = 0;
let heroVisible = true;
let photoTimer: ReturnType<typeof setInterval> | undefined;
function schedulePhotos(): void {
  clearInterval(photoTimer);
  if (reducedMotion.matches || document.hidden || !heroVisible) return;
  let changes = 0;
  photoTimer = setInterval(() => {
    photoIndex = (photoIndex + 1) % movementImages.length;
    movementImages.forEach((image, index) => image.classList.toggle('is-current', index === photoIndex));
    if (++changes >= 3) clearInterval(photoTimer);
  }, 1100);
}
new IntersectionObserver(entries => { heroVisible = entries[0].isIntersecting; schedulePhotos(); }, { threshold: 0.1 }).observe(get('#apa'));
document.addEventListener('visibilitychange', schedulePhotos);
reducedMotion.addEventListener('change', schedulePhotos);
window.addEventListener('pagehide', () => clearInterval(photoTimer));
window.addEventListener('pageshow', schedulePhotos);

// Same four faces, order and 110ms cadence as the original intro. The resting
// word is static; only hover, focus or a touch activation starts the cycle.
const ligaWord = get<HTMLButtonElement>('.about-liga');
const ligaFaces = Array.from(ligaWord.querySelectorAll<HTMLElement>('.liga-cycle'));
let fontCycle: gsap.core.Timeline | undefined;
function setLigaFace(index: number): void {
  gsap.set(ligaFaces, { opacity: 0 });
  gsap.set(ligaFaces[index], { opacity: 1 });
}
function stopFontCycle(): void { fontCycle?.kill(); fontCycle = undefined; setLigaFace(3); }
function startFontCycle(repeat = true): void {
  stopFontCycle();
  if (reducedMotion.matches) return;
  fontCycle = gsap.timeline({ repeat: repeat ? -1 : 0, onComplete: () => setLigaFace(3) });
  for (let i = 0; i < 16; i++) fontCycle.call(() => setLigaFace(i % 4), [], i * 0.11);
  fontCycle.to({}, { duration: 0.11 });
}
setLigaFace(3);
ligaWord.addEventListener('pointerenter', event => { if (event.pointerType === 'mouse') startFontCycle(); });
ligaWord.addEventListener('pointerleave', stopFontCycle);
ligaWord.addEventListener('focus', () => startFontCycle());
ligaWord.addEventListener('blur', stopFontCycle);
ligaWord.addEventListener('click', () => { if (!finePointer.matches) startFontCycle(false); });
reducedMotion.addEventListener('change', stopFontCycle);
window.addEventListener('pagehide', stopFontCycle);

function syncIntroAppearance(): void {
  const doc = gate.querySelector<HTMLIFrameElement>('iframe')?.contentDocument;
  if (!doc) return;
  doc.documentElement.dataset.theme = root.dataset.theme;
  doc.documentElement.lang = root.lang;
  doc.documentElement.style.setProperty('--host-fg', root.dataset.theme === 'light' ? '#000' : '#fff');
  const skip = doc.querySelector('.skip');
  if (skip) skip.textContent = root.lang === 'en' ? 'Skip intro' : 'Langkau intro';
}
setupAksi(() => ScrollTrigger.refresh());
setupMemberCount();
setupPreferences();
window.addEventListener('liga:preferences', () => {
  syncIntroAppearance();
  ligaWord.setAttribute('aria-label', root.lang === 'en' ? 'Liga?, change typeface' : 'Liga?, tukar gaya huruf');
  ScrollTrigger.refresh();
});
ligaWord.setAttribute('aria-label', root.lang === 'en' ? 'Liga?, change typeface' : 'Liga?, tukar gaya huruf');
if (!playOnEntry) revealLanding(false);

reducedMotion.addEventListener('change', () => {
  if (reducedMotion.matches) {
    entrance?.progress(1);
    gsap.killTweensOf('.logo-object, .principle-panel');
    gsap.set('.logo-object', { clearProps: 'transform' });
  }
  if (landingReady) { configureMotion(); ScrollTrigger.refresh(); }
  mediaCarousel.layout();
});
window.addEventListener('pageshow', event => {
  if (!event.persisted) return;
  if (landingReady) { configureMotion(); ScrollTrigger.refresh(); mediaCarousel.layout(); }
  else { const frame = gate.querySelector<HTMLIFrameElement>('iframe'); if (frame) { attachIntro(frame); frame.dispatchEvent(new Event('load')); } }
});
window.addEventListener('pagehide', () => {
  introObserver?.disconnect(); clearTimeout(fallbackTimer);
  responsiveMotion?.revert(); scrollContext?.revert();
});

export {};
