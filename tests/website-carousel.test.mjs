import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import test from 'node:test';

const rootDir = resolve(fileURLToPath(new URL('..', import.meta.url)));
const siteDir = resolve(rootDir, 'website');
const scriptPath = resolve(siteDir, 'gallery-carousel.js');
const gallery = JSON.parse(readFileSync(resolve(rootDir, '_data/gallery.json'), 'utf8'));
const defaultSlides = gallery.slides.map((slide) => ({
  title: slide.title,
  source: slide.image.replace(/^\/website\/assets\//, ''),
  alt: slide.alt,
  description: slide.description,
}));

class Element {
  constructor(dataset = {}, inside = false) {
    this.dataset = dataset;
    this.inside = inside;
    this.attributes = new Map();
    this.textContent = '';
    this.listeners = new Map();
    this.classes = new Set();
    this.classList = {
      add: (name) => this.classes.add(name),
      remove: (name) => this.classes.delete(name),
      contains: (name) => this.classes.has(name),
    };
  }

  setAttribute(name, value) { this.attributes.set(name, String(value)); }
  getAttribute(name) { return this.attributes.get(name) ?? null; }
  removeAttribute(name) { this.attributes.delete(name); }
  addEventListener(type, handler) { this.listeners.set(type, handler); }
  removeEventListener(type, handler) { if (this.listeners.get(type) === handler) this.listeners.delete(type); }
  dispatch(type) { this.listeners.get(type)?.({ type, target: this }); }
  closest() { return this; }
  showModal() { this.open = true; }
  close() { this.open = false; }
}

function createHarness({ reducedMotion = false, assetBase = 'assets/', slides = defaultSlides } = {}) {
  assert.ok(existsSync(scriptPath), 'the carousel runtime should exist so its real behavior can be exercised');
  const source = readFileSync(scriptPath, 'utf8');
  const image = new Element();
  image.setAttribute('src', 'assets/spectrum-community.png');
  const openImage = new Element({ carouselAction: 'open-image' }, true);
  const lightbox = new Element();
  const fullImage = new Element();
  const closeLightbox = new Element({ carouselAction: 'close-image' }, true);
  const title = new Element();
  const description = new Element();
  const counter = new Element();
  const announcement = new Element();
  const dots = slides.map((slide, index) => new Element({
    carouselSlide: String(index),
    slideTitle: slide.title,
    slideSource: slide.source,
    slideAlt: slide.alt,
    slideDescription: slide.description,
  }, true));
  const elements = new Map([
    ['[data-carousel-image]', image],
    ['[data-carousel-lightbox]', lightbox],
    ['[data-carousel-full-image]', fullImage],
    ['[data-carousel-open]', openImage],
    ['[data-carousel-title]', title],
    ['[data-carousel-description]', description],
    ['[data-carousel-count]', counter],
    ['[data-carousel-announcement]', announcement],
  ]);
  const root = new Element({ carouselAssetBase: assetBase });
  root.listeners = new Map();
  root.querySelector = (selector) => elements.get(selector) ?? null;
  root.querySelectorAll = (selector) => selector === '[data-carousel-slide]' ? dots : [];
  root.contains = (element) => Boolean(element?.inside);
  const timerMap = new Map();
  let nextTimerId = 1;
  const windowListeners = new Map();
  const documentListeners = new Map();
  const mediaListeners = new Map();
  const media = {
    matches: reducedMotion,
    addEventListener(type, callback) { mediaListeners.set(type, callback); },
  };
  const document = {
    hidden: false,
    querySelector: (selector) => selector === '[data-feature-carousel]' ? root : null,
    addEventListener(type, callback) { documentListeners.set(type, callback); },
  };
  const window = {
    matchMedia: () => media,
    setTimeout(callback, delay) {
      const id = nextTimerId++;
      timerMap.set(id, { callback, delay });
      return id;
    },
    clearTimeout(id) { timerMap.delete(id); },
  };

  vm.runInNewContext(source, { document, window }, { filename: scriptPath });

  const fireTimer = () => {
    assert.equal(timerMap.size, 1, 'exactly one autoplay timer should be active');
    const [id, timer] = timerMap.entries().next().value;
    timerMap.delete(id);
    assert.equal(timer.delay, 7000, 'autoplay should wait seven seconds between slides');
    timer.callback();
  };
  const dispatch = (type, target = root, extra = {}) => {
    const listener = root.listeners.get(type) ?? documentListeners.get(type) ?? mediaListeners.get(type);
    assert.ok(listener, `expected a ${type} listener`);
    listener({ type, target, ...extra });
  };

  return { image, title, description, counter, announcement, dots, root, media, document, timerMap, fireTimer, dispatch, lightbox, fullImage, openImage, closeLightbox };
}

test('feature carousel shows one labelled slide, CMS-generated accessible selectors, and the theme caveat', () => {
  const html = readFileSync(resolve(siteDir, 'index.html'), 'utf8');
  const css = readFileSync(resolve(siteDir, 'site.css'), 'utf8');
  const section = html.match(/<section\b[^>]*id="screenshots"[^>]*>[\s\S]*?<\/section>/i)?.[0] ?? '';

  assert.match(section, /data-feature-carousel[^>]*role="region"/i);
  assert.match(section, /aria-roledescription="carousel"/i);
  assert.match(section, /data-carousel-image[^>]*src="\{\{ first_slide\.image \| relative_url \}\}"/i);
  assert.equal([...section.matchAll(/<img\b/gi)].length, 2,
    'the lightbox image should be present without loading a second screenshot in advance');
  assert.match(section, /data-carousel-open[^>]*aria-label="Open full-size screenshot"/i);
  assert.match(section, /<dialog[^>]*data-carousel-lightbox/i);
  assert.match(section, /data-carousel-full-image(?![^>]*\bsrc=)/i,
    'the full-size image should not load until a visitor opens it');
  assert.match(section, /\{% for slide in site\.data\.gallery\.slides %\}[\s\S]*?data-slide-title="\{\{ slide\.title \| escape \}\}"[\s\S]*?data-slide-source=/i,
    'each CMS gallery item should provide the title, image source, alt text, and description to its selector');
  assert.equal(gallery.slides.length, 11, 'the seeded gallery should preserve the eleven existing feature slides');
  assert.match(gallery.description, /explore eleven parts/i);
  assert.match(gallery.description, /different included themes/i,
    'visitors should know the screenshots show different included themes');
  assert.match(section, /data-carousel-action="previous"[^>]*aria-label="Previous screenshot"/i);
  assert.match(section, /data-carousel-action="next"[^>]*aria-label="Next screenshot"/i);
  assert.doesNotMatch(section, /class="shot"/, 'the four small screenshot tiles should be removed');
  const compactRules = css.match(/@media\s*\(max-width:\s*620px\)\s*\{([\s\S]*?)\n\s{4}\}/i)?.[1] ?? '';
  assert.match(compactRules, /\.carousel-dots\s*\{[^}]*gap:\s*5px/i,
    'the ten selectors should fit beside the arrows on narrow screens');
  assert.match(compactRules, /\.carousel-dot\s*\{[^}]*width:\s*8px[^}]*height:\s*8px/i);
  assert.match(compactRules, /\.carousel-dot\[aria-current="true"\]\s*\{[^}]*width:\s*18px/i);
});

test('opening the active screenshot loads its original source in a closable modal', () => {
  const { image, fullImage, lightbox, openImage, closeLightbox, dispatch } = createHarness();

  assert.equal(fullImage.getAttribute('src'), null, 'the full-size image should stay unloaded until requested');
  dispatch('click', openImage);
  assert.equal(lightbox.open, true);
  assert.equal(fullImage.getAttribute('src'), image.getAttribute('src'));
  assert.equal(fullImage.getAttribute('alt'), image.getAttribute('alt'));

  dispatch('click', closeLightbox);
  assert.equal(lightbox.open, false);
});

test('carousel starts with the Spectrum screenshot and only loads the active slide', () => {
  const { image, title, description, counter, dots, timerMap } = createHarness();

  assert.equal(image.getAttribute('src'), 'assets/spectrum-community.png');
  assert.equal(image.getAttribute('alt'), 'Spectrum community with forums, chat lobbies, saved threads and the RSI Enhanced sidebar');
  assert.equal(title.textContent, 'Spectrum Community');
  assert.match(description.textContent, /forums, chat lobbies and saved threads/i);
  assert.equal(counter.textContent, '01 / 11');
  assert.equal(dots[0].getAttribute('aria-current'), 'true');
  assert.equal(dots[0].getAttribute('aria-label'), 'Show Spectrum Community');
  assert.equal(dots[1].getAttribute('aria-current'), null);
  assert.equal(timerMap.size, 1);
});

test('manual navigation updates the slide and wraps at both ends', () => {
  const { image, title, description, counter, announcement, dots, dispatch } = createHarness();
  const next = new Element({ carouselAction: 'next' }, true);
  const previous = new Element({ carouselAction: 'previous' }, true);

  dispatch('click', next);
  assert.equal(image.getAttribute('src'), 'assets/funding-stats.png');
  assert.equal(image.classList.contains('is-changing'), true, 'new screenshots should fade in after loading');
  image.dispatch('load');
  assert.equal(image.classList.contains('is-changing'), false);
  assert.equal(title.textContent, 'Funding Stats');
  assert.match(description.textContent, /live totals and open detailed history charts/i);
  assert.equal(counter.textContent, '02 / 11');
  assert.equal(dots[1].getAttribute('aria-current'), 'true');
  assert.match(announcement.textContent, /Funding Stats/);

  dispatch('click', previous);
  assert.equal(title.textContent, 'Spectrum Community');
  dispatch('click', dots[2]);
  assert.equal(title.textContent, 'Roadmap Release View');
  assert.equal(counter.textContent, '03 / 11');
  assert.equal(dots[2].getAttribute('aria-current'), 'true');
  dispatch('click', previous);
  assert.equal(image.getAttribute('src'), 'assets/funding-stats.png');
  dispatch('click', previous);
  assert.equal(image.getAttribute('src'), 'assets/spectrum-community.png');
  dispatch('click', previous);
  assert.equal(image.getAttribute('src'), 'assets/ToS.png');
  assert.equal(title.textContent, 'Terms of Service');
  assert.equal(counter.textContent, '11 / 11');
  dispatch('click', next);
  assert.equal(title.textContent, 'Spectrum Community');
});

test('all eleven feature captions are concise and each screenshot asset exists locally', () => {
  const { image, title, description, dots, dispatch } = createHarness();
  const expected = [
    ['Spectrum Community', 'spectrum-community.png'],
    ['Funding Stats', 'funding-stats.png'],
    ['Roadmap Release View', 'roadmap-release-view.png'],
    ['Dev Tracker', 'dev-tracker.png'],
    ['Pledge Store: Ships', 'pledge-store-ships.png'],
    ['Pledge Store: Gear', 'pledge-store-gear.png'],
    ['Organizations', 'organizations.png'],
    ['Comm-Link', 'comm-link.png'],
    ['My Hangar', 'my-hangar.png'],
    ['Personal Dashboard', 'personal-dashboard.png'],
    ['Terms of Service', 'ToS.png'],
  ];

  expected.forEach(([expectedTitle, filename], index) => {
    dispatch('click', dots[index]);
    assert.equal(title.textContent, expectedTitle);
    assert.equal(image.getAttribute('src'), `assets/${filename}`);
    assert.ok(description.textContent.length > 12 && description.textContent.length < 100,
      `${expectedTitle} should have a short, useful description`);
    assert.ok(existsSync(resolve(siteDir, 'assets', filename)), `${filename} should be packaged locally`);
  });
});

test('Spectrum Community uses the full-resolution screenshot dimensions', () => {
  const screenshot = readFileSync(resolve(siteDir, 'assets', 'spectrum-community.png'));
  const htmlPages = [
    readFileSync(resolve(siteDir, 'index.html'), 'utf8'),
    readFileSync(resolve(rootDir, 'index.html'), 'utf8'),
  ];
  assert.equal(screenshot.toString('ascii', 1, 4), 'PNG');
  assert.equal(screenshot.readUInt32BE(16), 2547);
  assert.equal(screenshot.readUInt32BE(20), 1273);
  for (const html of htmlPages) assert.match(html, /data-carousel-image[^>]*width="2547" height="1273"/i);
});

test('both entry pages reference the CMS gallery and carousel script', () => {
  const rootHtml = readFileSync(resolve(rootDir, 'index.html'), 'utf8');
  const websiteHtml = readFileSync(resolve(siteDir, 'index.html'), 'utf8');
  for (const [html, assetBase, scriptPath] of [
    [rootHtml, 'website/assets/', 'website/gallery-carousel.js'],
    [websiteHtml, 'assets/', 'gallery-carousel.js'],
  ]) {
    const section = html.match(/<section\b[^>]*id="screenshots"[^>]*>[\s\S]*?<\/section>/i)?.[0] ?? '';
    assert.ok(section.includes(`data-carousel-asset-base="${assetBase}"`));
    assert.match(section, /\{% for slide in site\.data\.gallery\.slides %\}/);
    assert.match(section, /data-slide-description="\{\{ slide\.description \| escape \}\}"/);
    assert.ok(html.includes(`<script src="${scriptPath}" defer></script>`));
  }
});

test('Pages-root carousel resolves slides from its website asset folder', () => {
  const { image, dispatch } = createHarness({ assetBase: 'website/assets/' });
  const next = new Element({ carouselAction: 'next' }, true);

  dispatch('click', next);
  assert.equal(image.getAttribute('src'), 'website/assets/funding-stats.png');
  dispatch('click', new Element({ carouselSlide: '10' }, true));
  assert.equal(image.getAttribute('src'), 'website/assets/ToS.png');
  assert.equal(image.getAttribute('alt'), 'Terms of Service page with contents navigation, earlier versions and a comparison tool');
});

test('autoplay pauses for hover, focus, hidden pages and reduced motion, then resumes safely', () => {
  const carousel = createHarness();
  const { timerMap, dispatch, document, media, title, fireTimer } = carousel;

  assert.equal(timerMap.size, 1);
  fireTimer();
  assert.equal(title.textContent, 'Funding Stats');

  dispatch('pointerenter');
  assert.equal(timerMap.size, 0);
  dispatch('pointerleave');
  assert.equal(timerMap.size, 1);
  dispatch('focusin', new Element({}, true));
  assert.equal(timerMap.size, 0);
  dispatch('focusout', new Element({}, true), { relatedTarget: new Element({}, true) });
  assert.equal(timerMap.size, 0, 'moving focus between carousel controls should keep autoplay paused');
  dispatch('focusout', new Element({}, true), { relatedTarget: null });
  assert.equal(timerMap.size, 1);

  document.hidden = true;
  dispatch('visibilitychange', document);
  assert.equal(timerMap.size, 0);
  document.hidden = false;
  dispatch('visibilitychange', document);
  assert.equal(timerMap.size, 1);

  media.matches = true;
  dispatch('change');
  assert.equal(timerMap.size, 0);
  assert.equal(carousel.image.classList.contains('is-changing'), false,
    'enabling reduced motion should cancel an in-progress slide fade');
  media.matches = false;
  dispatch('change');
  assert.equal(timerMap.size, 1);

  const reduced = createHarness({ reducedMotion: true });
  assert.equal(reduced.timerMap.size, 0, 'reduced-motion users should never start autoplay');
});

test('carousel slide count and content come from its CMS-authored selectors', () => {
  const slides = [
    { title: 'First', source: 'custom/first.webp', alt: 'First image', description: 'First description.' },
    { title: 'Second', source: 'custom/second.webp', alt: 'Second image', description: 'Second description.' },
    { title: 'Third', source: 'custom/third.webp', alt: 'Third image', description: 'Third description.' },
  ];
  const { image, title, description, counter, dots, dispatch } = createHarness({ slides });

  assert.equal(dots.length, 3);
  assert.equal(image.getAttribute('src'), 'assets/custom/first.webp');
  assert.equal(image.getAttribute('alt'), 'First image');
  assert.equal(title.textContent, 'First');
  assert.equal(description.textContent, 'First description.');
  assert.equal(counter.textContent, '01 / 03');
  dispatch('click', new Element({ carouselAction: 'next' }, true));
  assert.equal(image.getAttribute('src'), 'assets/custom/second.webp');
  dispatch('click', dots[2]);
  assert.equal(title.textContent, 'Third');
  assert.equal(counter.textContent, '03 / 03');
  dispatch('click', new Element({ carouselAction: 'next' }, true));
  assert.equal(image.getAttribute('src'), 'assets/custom/first.webp');
});
