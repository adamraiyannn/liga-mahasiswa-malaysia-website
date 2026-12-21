import { gsap } from 'gsap';
import { CustomEase } from 'gsap/CustomEase';
import { createDotGrid } from './dot-grid';

gsap.registerPlugin(CustomEase);
CustomEase.create('reference-ui', '.645,.045,.355,1');

function element<T extends HTMLElement>(selector: string): T {
  const node = document.querySelector<T>(selector);
  if (!node) throw new Error(`Missing element: ${selector}`);
  return node;
}

const root = document.documentElement;
const closing = element('.closing');
const variants = Array.from(document.querySelectorAll<HTMLElement>('.culture-font'));
const position = element('.culture-position');
const scale = element('.culture-scale');
const grid = createDotGrid(element<HTMLCanvasElement>('.dot-grid'));
const replay = element<HTMLButtonElement>('.replay');
const skip = element<HTMLButtonElement>('.skip');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let timeline: gsap.core.Timeline | undefined;

// Reference: four 110ms font changes, repeated four times after a 600ms lead-in.
const REVEAL = 0.6 + 16 * 0.11;

// Offset that moves each line onto the exact centre of the viewport. During the
// font cycle only "Liga" shows and sits dead centre; once the cycle ends the two
// lines split apart — "Liga" up, "Mahasiswa" down — into their resting lockup.
let ligaStartY = 0;
let closingStartY = 0;

// The gap between the zoom-out and the split, so the recede reads as its own beat.
const SPLIT = REVEAL + 0.65;

function measureShifts(): void {
  const previousLiga = Number(gsap.getProperty(position, 'y')) || 0;
  const previousClosing = Number(gsap.getProperty(closing, 'y')) || 0;
  // Hug the cycling word's trimmed cap box so the lockup stays tight now that
  // both lines share the same optical height.
  const ligaHeight = variants[3].offsetHeight;
  if (ligaHeight > 0) position.style.height = `${ligaHeight}px`;
  gsap.set([position, closing], { y: 0 });
  const centre = window.innerHeight / 2;
  const ligaBox = position.getBoundingClientRect();
  const closingBox = closing.getBoundingClientRect();
  ligaStartY = centre - (ligaBox.top + ligaBox.height / 2);
  // Mahasiswa waits just under the centre line — a small positive offset keeps
  // it from sitting exactly on top of Liga while it blurs in.
  closingStartY = centre - (closingBox.top + closingBox.height / 2) + closingBox.height * 0.3;
  gsap.set(position, { y: previousLiga });
  gsap.set(closing, { y: previousClosing });
}

function setVariant(index: number): void {
  gsap.set(variants, { autoAlpha: 0 });
  gsap.set(variants[index], { autoAlpha: 1 });
}

function finishIntro(): void {
  timeline?.kill();
  root.classList.remove('is-intro');
  setVariant(3);
  gsap.set(closing, { autoAlpha: 1, filter: 'blur(0px)', y: 0 });
  gsap.set(scale, { autoAlpha: 1, scale: 1, z: 0, filter: 'blur(0px)' });
  gsap.set(position, { y: 0 });
  grid.finish();
  gsap.set(replay, { visibility: 'visible' });
  skip.hidden = true;
  replay.hidden = false;
}

function playIntro(): void {
  timeline?.kill();
  root.classList.add('is-intro');
  window.scrollTo({ top: 0, behavior: 'instant' });
  replay.hidden = true;
  skip.hidden = false;
  if (reducedMotion.matches) {
    finishIntro();
    return;
  }

  measureShifts();
  gsap.set(closing, { autoAlpha: 0, filter: 'blur(30px)', y: closingStartY });
  gsap.set(variants, { autoAlpha: 0 });
  gsap.set(position, { y: ligaStartY });
  // Depth entrance: the cycle starts close to the camera and slightly out of
  // focus, then recedes along -Z into its plane while the blur clears.
  gsap.set(scale, { transformPerspective: 900, scale: 1.42, z: 170, filter: 'blur(18px)', autoAlpha: 0 });
  grid.reveal();

  timeline = gsap.timeline({ delay: 0.35, onComplete: () => {
    skip.hidden = true;
    replay.hidden = false;
    gsap.set(replay, { visibility: 'visible' });
  } });
  timeline.to(scale, { autoAlpha: 1, duration: 1.2, ease: 'power3.inOut' }, 0);
  timeline.to(scale, { scale: 1.26, z: 0, filter: 'blur(0px)', duration: REVEAL, ease: 'power3.out' }, 0);
  for (let i = 0; i < 16; i++) {
    timeline.call(() => setVariant(i % 4), [], 0.6 + i * 0.11);
  }
  timeline.call(() => root.classList.remove('is-intro'), [], REVEAL);
  // Zoom-out beat: the cycling word recedes from its oversized cycle scale to
  // its final size, and only then do the two lines slide apart.
  timeline.to(scale, { scale: 1, duration: 0.8, ease: 'power2.inOut' }, REVEAL);
  // The source's soft-focus reveal is deliberately retained for visual fidelity;
  // it starts as the split begins so the zoom-out above reads on its own.
  timeline.to(closing, { autoAlpha: 1, filter: 'blur(0px)', duration: 0.8, ease: 'power2.out' }, SPLIT - 0.05);
  // The two lines separate from the centre: "Liga" rises, "Mahasiswa" settles.
  timeline.to(position, { y: 0, duration: 0.9, ease: 'expo.out' }, SPLIT);
  timeline.to(closing, { y: 0, duration: 0.9, ease: 'expo.out' }, SPLIT);
}

replay.addEventListener('click', playIntro);
skip.addEventListener('click', () => finishIntro());
reducedMotion.addEventListener('change', () => { if (reducedMotion.matches) finishIntro(); });
document.addEventListener('visibilitychange', () => {
  if (document.hidden) timeline?.pause();
  else timeline?.resume();
});

let resizeTimer: ReturnType<typeof setTimeout> | undefined;
window.addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    const cycling = root.classList.contains('is-intro') && !!timeline && timeline.time() < REVEAL;
    measureShifts();
    if (cycling) {
      gsap.set(position, { y: ligaStartY });
      gsap.set(closing, { y: closingStartY });
    }
  }, 150);
});

async function start(): Promise<void> {
  await Promise.all([
    document.fonts.load('700 100px America'),
    document.fonts.load('300 100px Trim'),
    document.fonts.load('300 100px Playground'),
    document.fonts.load('700 100px Gooper'),
    document.fonts.load('italic 400 100px Exposure'),
  ]);
  playIntro();
}
start().catch(finishIntro);
