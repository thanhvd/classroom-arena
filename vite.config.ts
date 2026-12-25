import { defineConfig } from 'vitest/config'

// Added to the built page only: the development server needs a connection for live updates.
const contentSecurityPolicy = [
  "default-src 'self'",
  "connect-src 'none'",
  "style-src 'self'",
  "style-src-attr 'unsafe-inline'",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
].join('; ')

export default defineConfig({
  base: './', // the build works from any folder on any host
  build: { modulePreload: { polyfill: false } }, // the polyfill uses fetch, which the policy blocks
  plugins: [
    {
      name: 'built-page-head',
      apply: 'build',
      transformIndexHtml: {
        order: 'post',
        handler: (html) => ({
          // Nothing is painted until the script has set the theme (no white flash in a dark room).
          html: html.replace('<script type="module"', '<script type="module" blocking="render"'),
          tags: [
            {
              tag: 'meta',
              attrs: { 'http-equiv': 'Content-Security-Policy', content: contentSecurityPolicy },
              injectTo: 'head-prepend',
            },
          ],
        }),
      },
    },
  ],
  // Some tests try thousands of draws; a busy or old computer needs more than the usual 5 seconds.
  test: { include: ['src/**/*.test.ts'], css: true, testTimeout: 30_000 },
})
