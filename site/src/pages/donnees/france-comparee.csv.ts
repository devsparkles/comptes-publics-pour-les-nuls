import type { APIRoute } from 'astro';
import { toCsv } from '../../lib/compare';
import { COMPARE_SOURCE_ID, compareModel } from '../../lib/compare-data';

export const GET: APIRoute = () =>
  new Response(toCsv(compareModel(), COMPARE_SOURCE_ID), { headers: { 'Content-Type': 'text/csv; charset=utf-8' } });
