import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

const rootDir = resolve(fileURLToPath(new URL('..', import.meta.url)));
const read = (file) => readFileSync(resolve(rootDir, file), 'utf8');
const config = read('.pages.yml');
const settings = JSON.parse(read('_data/site_settings.json'));
const links = JSON.parse(read('_data/site_links.json'));
const roadmapData = JSON.parse(read('_data/roadmap.json'));

test('Pages CMS exposes content-only panels for the existing site content areas', () => {
  for (const panel of [
    'name: site-settings',
    'name: homepage',
    'name: screenshot-gallery',
    'name: faq',
    'name: site-links',
    'name: release-notes',
  ]) assert.ok(config.includes(panel), `${panel} panel should be configured`);

  assert.match(config, /input: website\/assets[\s\S]*output: \/website\/assets/,
    'CMS uploads should use the existing website asset folder');
  assert.match(config, /name: news[\s\S]*path: _news/,
    'the existing News collection should remain available');
  assert.match(config, /name: roadmap[\s\S]*path: _data\/roadmap\.json/,
    'the existing Roadmap data file should remain available');
  assert.match(config, /name: published[\s\S]*type: boolean[\s\S]*publicly readable/i,
    'the release-note visibility control should explain the public repository limitation');
  assert.match(config, /name: date[\s\S]*type: date/,
    'release notes should support an optional publication date');

  const mediaPaths = [...read('_data/gallery.json').matchAll(/"image": "([^"]+)"/g)].map(([, image]) => image);
  assert.equal(mediaPaths.length, 11);
  for (const image of mediaPaths) assert.ok(image.startsWith('/website/assets/'), `${image} should use the configured CMS media output path`);
  assert.match(links.navigation.chrome_store_url, /^https:\/\//);
  assert.match(settings.site_description, /RSI website/i);
});

test('homepage, News, Roadmap, and article templates consume CMS content without exposing layout fields', () => {
  const home = read('website/index.html');
  const news = read('website/news.html');
  const roadmap = read('website/roadmap.html');
  const article = read('_layouts/news-article.html');

  for (const page of [home, news, roadmap, article]) {
    assert.match(page, /site\.data\.site_settings\.current_version/);
    assert.match(page, /site\.data\.site_links\.navigation\.news_url/);
    assert.match(page, /site\.data\.site_links\.footer\.privacy_url/);
    assert.match(page, /site\.data\.site_settings\.site_identity/);
  }

  assert.match(home, /site\.data\.homepage\.hero/);
  assert.match(home, /site\.data\.homepage\.features\[feature_key\]/);
  assert.match(home, /site\.data\.gallery\.slides/);
  assert.match(home, /site\.data\.faq\.left_column/);
  assert.match(home, /site\.data\.faq\.right_column/);
  assert.match(home, /published_releases = site\.release_notes \| where: "published", true/);
  assert.doesNotMatch(home, /What’s new in RSI Enhanced 1\.2\.1|CHANGED<\/h3>/,
    'release-note wording should come from the release collection');

  assert.match(news, /site\.data\.site_settings\.news_hero_title/);
  assert.match(news, /published_news = site\.news \| where: "published", true/,
    'draft News entries should not be shown on the public News page');
  assert.match(roadmap, /site\.data\.site_settings\.roadmap_hero_title/);
  assert.match(roadmap, /site\.data\.roadmap\.generations/);
  assert.match(roadmap, /site\.data\.roadmap\.technologies/);
  assert.match(article, /site\.data\.site_links\.navigation\.chrome_store_url/);
  assert.match(article, /page\.meta_note/);

  assert.equal(roadmapData.generations.length > 0, true);
  assert.equal(roadmapData.technologies.length, 13, 'existing roadmap technologies should remain in the data source');
});
