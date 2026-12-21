/** @param {import('vite').ViteDevServer | import('vite').PreviewServer} server */
function directoryRoutes(server) {
  server.middlewares.use((request, response, next) => {
    const url = new URL(request.url ?? '/', 'http://localhost');
    const path = unprefixedPath(url.pathname);
    const campus = path.match(/^\/kampus\/([a-z0-9-]+)\/?$/);
    if (campus) { response.writeHead(301, { Location: `/kampus/${url.search}#${campus[1]}` }); response.end(); return; }
    if (url.pathname === '/v2' || url.pathname.startsWith('/v2/')) { response.writeHead(301, { Location: path + url.search }); response.end(); return; }
    if (path.startsWith('/cawangan')) { response.writeHead(301, { Location: url.pathname.replace('/cawangan', '/kampus') + url.search }); response.end(); return; }
    if (url.pathname === '/v2' || ['/utama', '/sejarah', '/borang', '/ahli', '/jawatankuasa', '/kampus', '/daftar', '/sahkan', '/privacy-policy', '/terms-and-conditions'].includes(path) || /^\/kampus\/[a-z0-9-]+$/.test(path)) {
      response.writeHead(302, { Location: `${url.pathname}/${url.search}` });
      response.end();
      return;
    }
    next();
  });
}

/** @type {import('vite').UserConfigExport} */
export default async ({ mode, isPreview }) => {
  const brand = await brandAssets();
  return ({
   base: '/',
  plugins: [{
    name: 'liga-metadata',
    transformIndexHtml: { order: 'post', handler: (html, context) => siteMetadata(html, context.path, brand) },
    generateBundle() {
      for (const file of brand.files) this.emitFile({ type: 'asset', fileName: file.name, source: file.source });
    },
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        const path = new URL(request.url || '/', 'http://localhost').pathname;
        const file = brand.files.find(file => path === `/${file.name}`);
        if (!file) return next();
        response.writeHead(200, { 'Content-Type': file.name.endsWith('.svg') ? 'image/svg+xml' : 'image/png' });
        response.end(file.source);
      });
    },
  }, {
    name: 'liga-browser-document',
    transformIndexHtml: { order: 'pre', handler: html => siteDocumentMarkup(html) },
  }, {
    name: 'liga-drive-backgrounds',
    enforce: 'pre',
    transform(source, id) {
      if (id.replaceAll('\\', '/').includes('/src/') && id.endsWith('.css')) return replaceBackgrounds(source);
    },
  }, {
    name: 'liga-root-intro-entry',
    transformIndexHtml: { order: 'pre', handler(html, context) {
      if (context.filename.replaceAll('\\', '/') === `${process.cwd().replaceAll('\\', '/')}/index.html`) {
        return [{ tag: 'script', attrs: { type: 'module', src: '/src/entry.ts' }, injectTo: 'body' }];
      }
      return replaceBackgrounds(homeContentMarkup(html.replace('<!-- LIGA_NATIONAL_COMMITTEE -->', nationalCommittee.length ? committeeGallery(nationalCommittee) : directoryNotice(committeePending))
        .replace('<!-- LIGA_ACTIVE_CHAPTERS -->', chapterTiles(branches)).replace('<!-- LIGA_CAMPUS_CARET -->', campusCaret).replace('<!-- LIGA_AKSI -->', aksiMarkup())));
    } },
  }, {
    name: 'liga-public-paths',
    transformIndexHtml: { order: 'post', handler: siteMarkup },
  }, {
    name: 'liga-directory-routes',
    configureServer: directoryRoutes,
    configurePreviewServer: directoryRoutes,
  }, {
    name: 'liga-instagram-api',
    configureServer(server) { installFeed(server, mode); },
    configurePreviewServer(server) { installFeed(server, mode); },
  }],
  build: {
    outDir: 'dist',
    rollupOptions: {
      input: {
        main: 'index.html',
        collection: 'design-system.html',
        utama: 'utama/index.html',
        sejarah: 'sejarah/index.html',
        borang: 'borang/index.html',
        ahli: 'ahli/index.html',
        jawatankuasa: 'jawatankuasa/index.html',
        kampus: 'kampus/index.html',
        daftar: 'daftar/index.html',
        sahkan: 'sahkan/index.html',
        privacy: 'privacy-policy/index.html',
        terms: 'terms-and-conditions/index.html',
      },
    },
  },
  });
};

/** @param {import('vite').ViteDevServer | import('vite').PreviewServer} server
 * @param {string} mode */
function installFeed(server, mode) {
  const env = { ...loadEnv(mode, process.cwd(), ''), ...process.env };
  server.middlewares.use(async (request, response, next) => {
    if (unprefixedPath(new URL(request.url ?? '/', 'http://localhost').pathname) !== '/api/instagram') return next();
    if (request.method !== 'GET') { response.writeHead(405, { Allow: 'GET' }); response.end(); return; }
    const result = await instagramFeed(env);
    response.writeHead(result.status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
    response.end(JSON.stringify(result.body));
  });
}
import { loadEnv } from 'vite';
import { instagramFeed } from './server/instagram.js';
import { branches, nationalCommittee, committeePending } from './src/committee-data.ts';
import { replaceBackgrounds } from './src/backgrounds.ts';
import { siteDocumentMarkup } from './src/site-document.ts';
import { readFileSync } from 'node:fs';
const campusCaret = readFileSync(new URL('./node_modules/@phosphor-icons/core/assets/regular/caret-right.svg', import.meta.url), 'utf8');
import { committeeGallery, chapterTiles, directoryNotice } from './src/committee-markup.ts';
import { siteMarkup, unprefixedPath } from './src/site-path.ts';
import { brandAssets } from './scripts/brand.mjs';
import { siteMetadata } from './src/meta.ts';
import { aksiMarkup } from './src/aksi.ts';
import { homeContentMarkup } from './src/home-content.ts';
