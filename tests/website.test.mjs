import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

const siteDir = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'website');
const projectDir = resolve(siteDir, '..');
const prototypeDir = resolve(siteDir, '..', 'mockups', 'rsi-enhanced-website-prototype');
const read = (name) => readFileSync(resolve(siteDir, name), 'utf8');
const readData = (name) => JSON.parse(readFileSync(resolve(projectDir, '_data', name), 'utf8'));
const settings = readData('site_settings.json');
const homepage = readData('homepage.json');
const siteLinks = readData('site_links.json');
const faqData = readData('faq.json');
const galleryData = readData('gallery.json');
const readPolicy = () => readFileSync(resolve(siteDir, '..', 'release', 'privacy-policy.html'), 'utf8');
const readChangelog = () => readFileSync(resolve(siteDir, '..', 'release', 'CHANGELOG-1.2.1.md'), 'utf8');
const escapeHtml = (text) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const pngSize = (name) => {
  const bytes = readFileSync(resolve(siteDir, name));
  assert.equal(bytes.toString('hex', 0, 8), '89504e470d0a1a0a', `${name} should be a PNG`);
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
};

test('GitHub Pages landing page has local styling, assets, and its existing policy link', () => {
  const html = read('index.html');
  const css = read('site.css');
  const page = resolve(siteDir, 'index.html');
  const pagesRoot = resolve(siteDir, '..');
  const rootPage = resolve(pagesRoot, 'index.html');
  assert.ok(existsSync(rootPage), 'GitHub Pages root should contain a landing-page entry point');
  const rootHtml = readFileSync(rootPage, 'utf8');
  const normalizedRootHtml = rootHtml
    .replace(/(src|href|poster|data-src)="website\/assets\//g, '$1="assets/')
    .replace('data-carousel-asset-base="website/assets/"', 'data-carousel-asset-base="assets/"')
    .replace('href="website/site.css"', 'href="site.css"')
    .replace('src="website/gallery-carousel.js"', 'src="gallery-carousel.js"')
    .replace('src="website/chapter-navigation.js"', 'src="chapter-navigation.js"')
    .replace('src="website/hero-motion.js"', 'src="hero-motion.js"')
    .replace('src="website/faq-motion.js"', 'src="faq-motion.js"');
  assert.equal(normalizedRootHtml, html,
    'Pages-root landing page should mirror the website source after local asset path changes');
  const localRefs = [...html.matchAll(/(?:src|href|data-src)="([^"]+)"/g)]
    .map((match) => match[1])
    .filter((ref) => !/^(?:https?:|#|mailto:|data:)/i.test(ref) && !ref.includes('{{'));

  assert.match(html, /<link[^>]+href="site\.css"/i);
  assert.match(html, /<title>RSI Enhanced — A browser extension for RSI<\/title>/);
  assert.match(html, /site\.data\.homepage\.hero\.eyebrow/);
  assert.match(html, /site\.data\.homepage\.hero\.heading_start[\s\S]*site\.data\.homepage\.hero\.heading_emphasis/);
  assert.equal(settings.current_version, '1.2.1', 'the website should continue to advertise the latest public release, not the unreleased package version');
  assert.match(html, /class="skip-link"[^>]+href="#main-content"/i);
  assert.match(html, /class="topbar[\s\S]*?Version \{\{ site\.data\.site_settings\.current_version/);
  assert.match(html, /site\.data\.site_links\.navigation\.chrome_store_url[\s\S]*site\.data\.site_links\.navigation\.firefox_store_url/);
  assert.match(html, /class="hero-space"[\s\S]*?<video class="hero-video"[^>]*muted[^>]*playsinline[^>]*loop[^>]*preload="none"[^>]*poster="assets\/field-guide-orbit\.png"[\s\S]*?<source data-src="assets\/hero-planet\.mp4" type="video\/mp4">[\s\S]*?<div class="hero-stars" aria-hidden="true"><\/div>/i,
    'the hero should use the supplied video, retain a static poster, and layer decorative stars over it');
  assert.doesNotMatch(html, /planet-turn-group|planet-surface-window|planet-texture-layer|planet-cloud-layer/i,
    'the old simulated SVG motion should not remain underneath the video');
  const heroVideo = readFileSync(resolve(siteDir, 'assets/hero-planet.mp4'));
  assert.equal(heroVideo.toString('ascii', 4, 8), 'ftyp', 'the local hero source should be an MP4 asset');
  assert.match(html, /field-guide-orbit\.png/i);
  assert.doesNotMatch(html, /field-guide-planet\.png|class="planet-globe"/i, 'hero should retain the approved horizon artwork rather than substitute a round globe');
  assert.doesNotMatch(html, /ship-flight-field|ship-orbit|class="spacecraft/i, 'hero should not include spacecraft');
  assert.match(html, /feature_keys = "spectrum,hangar,rsi,tos,dashboard"/,
    'feature sections stay in their current code-defined order');
  assert.equal((homepage.features && Object.keys(homepage.features).length), 5, 'CMS data should keep the five fixed feature chapters');
  assert.match(html, /site\.data\.homepage\.features\[feature_key\]/);
  assert.match(html, /id="chapter-\{\{ feature_key \}\}"/);
  assert.equal((html.match(/data-chapter-link/g) ?? []).length, 1, 'CMS data should fill the fixed chapter link template once');
  assert.match(homepage.features.dashboard.copy, /Hangar[\s\S]*Spectrum[\s\S]*Roadmap[\s\S]*funding[\s\S]*Concierge/i,
    'the Personal Dashboard copy should preserve its current capabilities');
  assert.doesNotMatch(html, /class="chapter-rail"|class="rail-note"/i, 'area navigation should not render as a side list');
  assert.match(homepage.features.spectrum.copy, /106 themes[\s\S]*nine reply layouts/i);
  assert.match(homepage.features.hangar.copy, /saved views[\s\S]*Collections[\s\S]*favourites[\s\S]*list or grid[\s\S]*export[\s\S]*full size[\s\S]*change report/i);
  assert.match(homepage.features.rsi.copy, /Pledge Store[\s\S]*Ship Matrix[\s\S]*Comm-Link[\s\S]*Dev Tracker/i);
  assert.match(html, /feature\.number[\s\S]*feature\.nav_label/);
  assert.match(homepage.features.tos.copy, /Choose a past version and use Compare versions to see wording added or removed/i);
  assert.equal(homepage.features.tos.image, '/website/assets/ToS.png');
  assert.match(html, /feature\.image \| relative_url[\s\S]*feature\.image_alt/);
  assert.match(homepage.getting_started.steps[0].copy, /Chrome, Edge and Brave[\s\S]*Firefox via Mozilla Add-ons/i);
  assert.doesNotMatch(html, /The Chrome Web Store is available for Chrome, Edge and Brave; Firefox is available from Add-ons\./);
  assert.equal(settings.site_identity, 'RSI Enhanced · An independent browser extension for Star Citizen’s RSI website.');
  assert.match(homepage.privacy.copy, /public ship prices from the SC Wiki API/i);
  assert.equal(siteLinks.footer.privacy_url, 'https://frostysm0.github.io/RSI-Enhanced/privacy-policy.html');
  for (const pageCopy of [html, rootHtml]) {
    assert.doesNotMatch(pageCopy, /class="compatibility-note"|Chrome users can install from the Chrome Web Store/i,
      'store compatibility paragraph should not appear on either landing page');
  }
  assert.match(rootHtml, /<title>RSI Enhanced — A browser extension for RSI<\/title>/);
  assert.match(rootHtml, /href="website\/site\.css"/i);
  assert.match(rootHtml, /poster="website\/assets\/field-guide-orbit\.png"/i);
  assert.match(rootHtml, /src="website\/assets\/rsi-enhanced-icon\.png"/i);
  assert.equal(siteLinks.navigation.firefox_store_url, 'https://addons.mozilla.org/en-GB/firefox/addon/rsi-enhanced/');
  assert.equal(siteLinks.navigation.firefox_store_label, 'Add to Firefox');
  assert.match(homepage.hero.quick_facts.map((fact) => fact.label).join(' '), /Available now/i);
  const rootRefs = [...rootHtml.matchAll(/(?:src|href|data-src)="([^"]+)"/g)]
    .map((match) => match[1])
    .filter((ref) => !/^(?:https?:|#|mailto:|data:)/i.test(ref) && !ref.includes('{{'));
  for (const ref of rootRefs) {
    assert.ok(existsSync(resolve(pagesRoot, ref)), `missing Pages-root resource: ${ref}`);
  }
  const publishedPolicy = resolve(pagesRoot, 'privacy-policy.html');
  assert.ok(existsSync(publishedPolicy), 'GitHub Pages root should contain the privacy policy');
  assert.ok(localRefs.length >= 5, 'page should use local visual assets');
  for (const ref of localRefs) {
    assert.ok(existsSync(resolve(dirname(page), ref)), `missing local page resource: ${ref}`);
  }
  assert.match(css, /:focus-visible/);
  assert.match(css, /\.area-selector\s*\{[^}]*grid-template-columns:\s*repeat\(5,\s*minmax\(0,\s*1fr\)\)/i);
  assert.match(css, /\.chapter-link/);
  assert.match(css, /\.chapter-link\[aria-current="location"\]/);
  assert.match(css, /skip-link:focus/);
  assert.match(css, /\.guide-reveal-ready\s+\.chapter:not\(\.is-visible\)/i,
    'chapters should reveal as they enter the viewport');
  assert.match(css, /@media\s*\(max-width:\s*620px\)[\s\S]*?\.area-selector[^\{]*\{[^}]*overflow-x:\s*auto/i,
    'the area picker should remain usable on narrow screens');
  assert.match(css, /\.release-notes summary:focus-visible/);
  assert.match(css, /prefers-reduced-motion/);
  assert.match(css, /@keyframes rsi-hero-enter/);
  assert.match(css, /@keyframes rsi-hero-drift/);
  assert.match(css, /@keyframes rsi-signal-pulse/);
  assert.match(css, /\.hero-video[\s\S]*?object-fit:\s*cover/i);
  assert.match(css, /\.hero-stars::before[\s\S]*?radial-gradient[\s\S]*?animation:\s*hero-stars-twinkle-a/i);
  assert.match(css, /\.hero-stars::after[\s\S]*?radial-gradient[\s\S]*?animation:\s*hero-stars-twinkle-b/i);
  assert.match(css, /\.hero-space\.hero-motion-active[\s\S]*?hero-stars::before[\s\S]*?animation-play-state:\s*running/i);
  assert.doesNotMatch(css, /ship-flight-field|ship-orbit|spacecraft|@keyframes ship-orbit/i, 'hero styles should not include spacecraft or their orbit animation');
  assert.match(css, /@media\s*\(prefers-reduced-motion:\s*reduce\)[\s\S]*?animation:\s*none\s*!important/);
  assert.match(css, /@media\s*\(prefers-reduced-motion:\s*reduce\)[\s\S]*?hero-space[\s\S]*?animation:\s*none\s*!important/i);
  assert.match(css, /@media\s*\(prefers-reduced-motion:\s*reduce\)[\s\S]*?\.chapter[\s\S]*?opacity:\s*1\s*!important/i);
  assert.match(html, /<script\s+src="gallery-carousel\.js"\s+defer><\/script>/i,
    'landing page should load only its deferred local carousel script');
  assert.match(html, /<script\s+src="chapter-navigation\.js"\s+defer><\/script>/i,
    'landing page should load its deferred local chapter navigation and reveal script');
  assert.match(html, /<script\s+src="hero-motion\.js"\s+defer><\/script>/i,
    'landing page should load its deferred local hero motion script');
  assert.match(rootHtml, /<script\s+src="website\/gallery-carousel\.js"\s+defer><\/script>/i,
    'Pages-root copy should load the mirrored local carousel script');
  assert.match(rootHtml, /<script\s+src="website\/chapter-navigation\.js"\s+defer><\/script>/i,
    'Pages-root copy should load the mirrored chapter navigation script');
  assert.match(rootHtml, /<script\s+src="website\/hero-motion\.js"\s+defer><\/script>/i,
    'Pages-root copy should load the mirrored hero motion script');
  assert.doesNotMatch(html, /<script\s+src="https?:/i, 'landing page should not load remote scripts');
});

test('both landing pages render published release notes from the editable release collection', () => {
  const html = read('index.html');
  const rootHtml = readFileSync(resolve(siteDir, '..', 'index.html'), 'utf8');
  const section = html.match(/<section\b[^>]*id="changelog"[^>]*>[\s\S]*?<\/section>/i)?.[0];
  const disclosure = html.match(/<details\b[^>]*class="release-notes"[^>]*>[\s\S]*?<\/details>/i)?.[0];
  const rootDisclosure = rootHtml.match(/<details\b[^>]*class="release-notes"[^>]*>[\s\S]*?<\/details>/i)?.[0];

  assert.ok(section, 'landing page should include a changelog section');
  assert.ok(disclosure, 'landing page should include a native changelog disclosure');
  assert.ok(rootDisclosure, 'Pages-root copy should include the same native changelog disclosure');
  assert.match(html, /assign published_releases = site\.release_notes \| where: "published", true \| sort: "release_order" \| reverse/,
    'only published notes should render, newest first');
  assert.doesNotMatch(section, /class="section-head"/, 'the collapsed section should not leave a separate heading block open');
  assert.match(disclosure, /class="release-notes-intro"/, 'release description should expand with the notes');
  assert.doesNotMatch(disclosure.match(/^<details\b[^>]*>/i)?.[0] ?? '', /\bopen(?:\s|=|>)/i,
    'changelog should start collapsed');
  for (const currentDisclosure of [disclosure, rootDisclosure]) {
    assert.match(currentDisclosure, /latest_release\.version/);
    assert.match(currentDisclosure, /for group in latest_release\.groups/);
    assert.match(currentDisclosure, /for release in published_releases offset:1/,
      'older releases should remain inside a collapsed history disclosure');
  }
  const currentReleaseFile = readFileSync(resolve(projectDir, '_release_notes', '1.2.1.md'), 'utf8');
  const previousReleaseFile = readFileSync(resolve(projectDir, '_release_notes', '1.2.0.md'), 'utf8');
  assert.match(currentReleaseFile, /version: '1\.2\.1'/);
  assert.match(currentReleaseFile, /published: true/);
  assert.match(previousReleaseFile, /version: '1\.2\.0'/);
  assert.match(previousReleaseFile, /published: true/);
  const canonicalRows = readChangelog().split(/\r?\n/)
    .filter(line => /^\* \*\*(?:Added|Changed|Fixed):\*\*/.test(line));
  const canonicalEntries = canonicalRows
    .map(line => line.replace(/^\* \*\*(?:Added|Changed|Fixed):\*\*\s*/, '').replaceAll('**', ''));
  const yamlItems = file => [...file.matchAll(/^\s+- '(.*)'$/gm)].map(([, item]) => item.replaceAll("''", "'").trim());
  assert.deepEqual(yamlItems(currentReleaseFile), canonicalEntries,
    'editable 1.2.1 groups should preserve the canonical release entries in order');
  assert.match(previousReleaseFile, /heading: 'ADDED'/);
  assert.match(previousReleaseFile, /My Hangar now supports saved views/);
  assert.equal(siteLinks.navigation.release_notes_url, '/#changelog');
  assert.equal(settings.current_version, '1.2.1');
  assert.match(homepage.features.spectrum.copy, /106 themes[\s\S]*nine reply layouts/i);
  assert.match(homepage.privacy.copy, /public ship prices from the SC Wiki API/i);
});

test('published privacy policy matches the canonical policy and covers current Roadmap and price lookups', () => {
  const canonical = readPolicy();
  const published = readFileSync(resolve(siteDir, '..', 'privacy-policy.html'), 'utf8');
  const limitedUse = canonical.match(/<h2>Limited use<\/h2>([\s\S]*?)<h2>/i)?.[1] ?? '';

  assert.equal(published, canonical, 'GitHub Pages policy should match the canonical policy');
  assert.match(published, /Firefox install disclosure/i);
  assert.match(canonical, /Roadmap cards you choose to watch[\s\S]*scan times and change history[\s\S]*public next-patch cards/i);
  assert.match(canonical, /public Roadmap snapshot[\s\S]*without browser credentials[\s\S]*six hours/i);
  assert.match(limitedUse, /public ship-price and ship-family lookups to the SC Wiki API/i);
});

test('website FAQ answers AI, trust, permission, and data questions with verifiable links', () => {
  const html = read('index.html');
  const rootHtml = readFileSync(resolve(siteDir, '..', 'index.html'), 'utf8');
  const faq = html.match(/<section\b[^>]*id="faq"[^>]*>[\s\S]*?<\/section>/i)?.[0];
  const rootFaq = rootHtml.match(/<section\b[^>]*id="faq"[^>]*>[\s\S]*?<\/section>/i)?.[0];

  assert.ok(faq, 'landing page should include an FAQ section');
  assert.equal(faqData.left_column.length + faqData.right_column.length, 4, 'CMS data should preserve four initial FAQ rows');
  assert.match(faq, /for item in site\.data\.faq\.left_column/);
  assert.match(faq, /for item in site\.data\.faq\.right_column/);
  assert.match(faq, /<summary>\{\{ item\.question \| escape \}\}/,
    'each CMS question should remain in a native keyboard-accessible disclosure summary');
  assert.match(faq, /<p>\{\{ item\.answer \| escape \}\}<\/p>/,
    'answers should be escaped before they reach the page');
  assert.equal((faq.match(/class="faq-column"/g) ?? []).length, 2, 'FAQ cards should live in independent columns');
  assert.equal((rootFaq?.match(/class="faq-column"/g) ?? []).length, 2, 'the Pages-root copy should also keep FAQ stacks independent');
  const faqCopy = [...faqData.left_column, ...faqData.right_column].map(item => `${item.question} ${item.answer}`).join(' ');
  assert.match(faqCopy, /Was AI used to help build RSI Enhanced\?/i);
  assert.match(faqCopy, /Yes\. AI tools are used to assist development by helping draft, review code/i);
  assert.match(faqCopy, /How can I trust this extension\?/i);
  assert.match(faqCopy, /public source code and release history on GitHub/i);
  assert.match(faqCopy, /no analytics or telemetry/i);
  assert.match(faqCopy, /Which permissions does RSI Enhanced request\?/i);
  assert.match(faqCopy, /api\.star-citizen\.wiki[\s\S]*?docs\.google\.com/i);
  const faqLinks = [...faqData.left_column, ...faqData.right_column].flatMap(item => item.links ?? []);
  assert.ok(faqLinks.some(link => link.url === 'https://github.com/FrostySM0/RSI-Enhanced'));
  assert.ok(faqLinks.some(link => link.url.startsWith('https://chromewebstore.google.com/detail/rsi-enhanced/')));
  assert.ok(faqLinks.some(link => link.url.startsWith('https://addons.mozilla.org/en-GB/firefox/addon/rsi-enhanced/')));
  assert.ok(faqLinks.some(link => link.url === siteLinks.footer.privacy_url));
  assert.match(rootHtml, /id="faq"/i, 'Pages-root landing page should include the FAQ');
  assert.doesNotMatch(html, /The settings sidebar identifies the displayed referral code/i,
    'the removed referral-code note should not return to release notes');
  assert.doesNotMatch(rootHtml, /The settings sidebar identifies the displayed referral code/i,
    'the root landing page should use the corrected release notes');
  assert.equal(siteLinks.navigation.faq_url, '/#faq', 'FAQ should be reachable from the CMS-backed navigation');
  assert.match(html, /<script\s+src="faq-motion\.js"\s+defer><\/script>/i);
  assert.match(rootHtml, /<script\s+src="website\/faq-motion\.js"\s+defer><\/script>/i);
  const faqCss = read('site.css');
  assert.match(faqCss, /\.faq-list\s*\{[^}]*grid-template-columns:\s*repeat\(2,\s*minmax\(0,\s*1fr\)\)/i);
  assert.match(faqCss, /\.faq-column\s*\{[^}]*align-self:\s*start[^}]*display:\s*grid[^}]*align-content:\s*start[^}]*gap:\s*12px/i,
    'FAQ columns should stack cards independently so one answer cannot stretch cards beside it');
  const faqMotion = read('faq-motion.js');
  assert.match(faqMotion, /prefers-reduced-motion/i);
  assert.match(faqMotion, /\.animate\(/);
  assert.match(faqMotion, /animation\.cancel\(/);
  assert.match(faqCss, /@media\s*\(max-width:\s*620px\)[\s\S]*?\.faq-list\s*\{\s*grid-template-columns:\s*1fr/i);

  const prototypeApp = readFileSync(resolve(prototypeDir, 'src', 'App.jsx'), 'utf8');
  const prototypeCss = readFileSync(resolve(prototypeDir, 'src', 'styles.css'), 'utf8');
  assert.match(prototypeApp, /\[FAQ_ITEMS\.slice\(0,\s*2\),\s*FAQ_ITEMS\.slice\(2\)\]\.map\(\(columnItems/);
  assert.match(prototypeApp, /className="faq-column" key=\{column\}/,
    'all new website concepts should render FAQ questions in independent stacks');
  assert.match(prototypeCss, /\.faq-column\s*\{[^}]*align-self:\s*start[^}]*display:\s*grid[^}]*align-content:\s*start[^}]*gap:\s*10px/i,
    'new website FAQ columns should not share row height');
});

test('install choices link to the live Chrome and Firefox store listings', () => {
  const html = read('index.html');
  for (const [key, label, url, icon] of [
    ['chrome', 'Add to Chrome', 'https://chromewebstore.google.com/detail/rsi-enhanced/dhpcnkklknjpbncbebljoefdnkikgcmi', 'chrome'],
    ['firefox', 'Add to Firefox', 'https://addons.mozilla.org/en-GB/firefox/addon/rsi-enhanced/', 'firefox'],
  ]) {
    assert.equal(siteLinks.navigation[`${key}_store_label`], label);
    assert.equal(siteLinks.navigation[`${key}_store_url`], url);
    assert.equal((html.match(new RegExp(`site\\.data\\.site_links\\.navigation\\.${key}_store_url`, 'g')) ?? []).length, 2,
      'header and hero should both use the editable store destination');
    assert.equal((html.match(new RegExp(`site\\.data\\.site_links\\.navigation\\.${key}_store_label`, 'g')) ?? []).length, 2,
      'header and hero should both use the editable store label');
    assert.match(html, new RegExp(`button-arrow browser-logo browser-logo--${icon}`));
  }
  const css = read('site.css');
  assert.match(css, /\.store-button\s*\{[^}]*height:\s*48px[^}]*min-height:\s*48px[^}]*white-space:\s*nowrap/s);
  assert.match(css, /\.button-arrow\s*\{(?=[^}]*margin-left:\s*2px)(?=[^}]*font-size:\s*16px)(?=[^}]*width:\s*1em)(?=[^}]*height:\s*1em)(?=[^}]*flex:\s*0\s+0\s+1em)[^}]*\}/s,
    'browser marks should use the same 16px footprint as the existing arrow');
  assert.match(css, /\.browser-logo img\s*\{[^}]*width:\s*100%[^}]*height:\s*100%[^}]*object-fit:\s*contain/s,
    'browser marks should fit inside the reserved icon footprint');
  assert.match(read('assets/chrome-logo.svg'), /<svg[^>]+viewBox="0 0 48 48"/i);
  assert.match(read('assets/firefox-logo.svg'), /<svg[^>]+viewBox="0 0 48 48"/i);
  assert.equal(homepage.getting_started.steps.length, 3);
  assert.match(homepage.getting_started.title, /Get started in three steps/i);
  assert.match(html, /for step in site\.data\.homepage\.getting_started\.steps/);

  const policy = readPolicy();
  assert.match(policy, /Firefox install disclosure/i);
  assert.match(policy, /Hangar index, its compact ownership-name summary, and any sanitized card fragments are reused for up to 24 hours/i);
});

test('feature gallery keeps high-resolution screenshots and the extension icon dimensions', () => {
  for (const file of [
    'assets/spectrum-community.png',
    'assets/personal-dashboard.png',
    'assets/my-hangar.png',
    'assets/funding-stats.png',
    'assets/roadmap-release-view.png',
    'assets/dev-tracker.png',
    'assets/pledge-store-ships.png',
    'assets/pledge-store-gear.png',
    'assets/organizations.png',
    'assets/comm-link.png',
    'assets/ToS.png',
  ]) {
    const size = pngSize(file);
    assert.ok(size.width >= 1100 && size.height >= 800, `${file} should retain a clear screenshot source, received ${size.width}×${size.height}`);
  }
  assert.deepEqual(pngSize('assets/rsi-enhanced-icon.png'), { width: 128, height: 128 });
});

