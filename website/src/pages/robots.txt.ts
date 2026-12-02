import type { APIRoute } from 'astro';
import { absoluteUrl } from '../lib/site.ts';

// Crawling stays allowed so that search engines can read each page's robots tag,
// which is "noindex" until the site is ready to launch.
export const GET: APIRoute = () =>
  new Response(`User-agent: *\nAllow: /\n\nSitemap: ${absoluteUrl('/sitemap-index.xml')}\n`, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
