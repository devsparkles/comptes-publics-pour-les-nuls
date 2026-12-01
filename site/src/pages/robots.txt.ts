import type { APIRoute } from 'astro';
import { IS_PRODUCTION } from '../lib/env';

export const GET: APIRoute = () => {
  const body = IS_PRODUCTION ? 'User-agent: *\nAllow: /\n' : 'User-agent: *\nDisallow: /\n';
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
