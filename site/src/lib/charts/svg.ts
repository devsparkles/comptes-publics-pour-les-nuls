/**
 * Petits graphiques SVG rendus en chaîne (build + navigateur). Pas de dépendance.
 * Conventions dataviz : traits 2px, grille discrète, étiquettes directes sélectives, texte en encre de texte.
 */
export interface Point { x: number; y: number; }
export interface Series { key: string; label: string; color: string; points: Point[]; }
export interface Frame { width: number; height: number; top: number; right: number; bottom: number; left: number; }

export const FRAME: Frame = { width: 600, height: 340, top: 16, right: 96, bottom: 32, left: 56 };
const TEXT = '#0b0c0c';
const MUTED = '#505a5f';
const GRID = '#e5e6e7';

import { formatValue } from '../format';

export type LinesOpts = { unit: string; label: string; frame?: Frame };
export type ColumnsOpts = { unit: string; label: string; seriesLabel: string; color: string; reference?: { y: number; label: string }; labelled?: number[]; frame?: Frame };
export type ChartSpec = { kind: 'lines'; series: Series[]; opts: LinesOpts } | { kind: 'columns'; points: Point[]; opts: ColumnsOpts };

export interface ChartMeta {
  spec: ChartSpec;
  kind: 'lines' | 'columns';
  frame: Frame;
  unit: string;
  yDomain: [number, number];
  series: { key: string; label: string; points: Point[] }[];
}
export interface Chart { svg: string; meta: ChartMeta; }

/** Graduation d'axe : « 120 % » plutôt que « 120,0 % ». */
export const tickFormat = (unit: string) => (v: number) => formatValue(v, unit).replace(/,0(?=\s)/, '');

export const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** Graduations « rondes » couvrant [min, max]. */
export function niceTicks(min: number, max: number, count = 5): number[] {
  if (min === max) return [min];
  const raw = (max - min) / count;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? 10 * mag;
  const start = Math.floor(min / step) * step;
  const ticks: number[] = [];
  for (let v = start; v <= max + step * 1e-9; v += step) ticks.push(Math.round(v * 1e6) / 1e6);
  if (ticks.at(-1)! < max) ticks.push(ticks.at(-1)! + step);
  return ticks;
}

export function scale(d0: number, d1: number, r0: number, r1: number) {
  return (v: number) => (d1 === d0 ? r0 : r0 + ((v - d0) / (d1 - d0)) * (r1 - r0));
}

function axes(f: Frame, yTicks: number[], y: (v: number) => number, xTicks: number[], x: (v: number) => number, fmt: (v: number) => string) {
  const grid = yTicks.map((t) =>
    `<line x1="${f.left}" x2="${f.width - f.right}" y1="${y(t)}" y2="${y(t)}" stroke="${t === 0 ? MUTED : GRID}" stroke-width="1"/>` +
    `<text x="${f.left - 8}" y="${y(t)}" dy="0.32em" text-anchor="end" fill="${MUTED}">${esc(fmt(t))}</text>`).join('');
  const xs = xTicks.map((t) =>
    `<text x="${x(t)}" y="${f.height - f.bottom + 20}" text-anchor="middle" fill="${MUTED}">${t}</text>`).join('');
  return grid + xs;
}

export function yearTicks(x0: number, x1: number, every = 5): number[] {
  const ticks = [];
  for (let t = Math.ceil(x0 / every) * every; t <= x1; t += every) ticks.push(t);
  return ticks;
}

/** Courbes avec étiquette directe en bout de ligne et calque de survol (réglette + infobulle, voir chart-hover). */
export function renderLines(series: Series[], opts: LinesOpts): Chart {
  const f = opts.frame ?? FRAME;
  const fmt = (v: number) => formatValue(v, opts.unit);
  const all = series.flatMap((s) => s.points);
  const xs = all.map((p) => p.x);
  const ys = all.map((p) => p.y);
  const x0 = Math.min(...xs);
  const x1 = Math.max(...xs);
  const yTicks = niceTicks(Math.min(0, ...ys), Math.max(...ys));
  const x = scale(x0, x1, f.left, f.width - f.right);
  const y = scale(yTicks[0], yTicks.at(-1)!, f.height - f.bottom, f.top);

  // Étiquettes de fin : évite les chevauchements en écartant verticalement (≥ 18 unités).
  const ends = series.map((s) => ({ s, last: s.points.at(-1)!, ly: y(s.points.at(-1)!.y) })).sort((a, b) => a.ly - b.ly);
  for (let i = 1; i < ends.length; i++) ends[i].ly = Math.max(ends[i].ly, ends[i - 1].ly + 18);

  const lines = series.map((s) => {
    const d = s.points.map((p, i) => `${i ? 'L' : 'M'}${x(p.x).toFixed(1)},${y(p.y).toFixed(1)}`).join('');
    return `<path d="${d}" fill="none" stroke="${s.color}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>`;
  }).join('');
  const labels = ends.map(({ s, last, ly }) =>
    `<circle cx="${x(last.x)}" cy="${y(last.y)}" r="4" fill="${s.color}" stroke="#fff" stroke-width="2"/>` +
    `<text x="${x(last.x) + 8}" y="${ly}" dy="0.32em" fill="${TEXT}" font-weight="700" class="halo">${esc(fmt(last.y))}</text>` +
    `<text x="${x(last.x) + 8}" y="${ly + 15}" dy="0.32em" fill="${MUTED}" font-size="12">${esc(s.label)}</text>`).join('');

  const hover = `<g class="chart-hover" aria-hidden="true" style="display:none"><line y1="${f.top}" y2="${f.height - f.bottom}" stroke="${TEXT}" stroke-width="1"/>` +
    series.map((s) => `<circle r="5" fill="${s.color}" stroke="#fff" stroke-width="2" data-key="${esc(s.key)}"/>`).join('') + '</g>';

  const svg = `<svg viewBox="0 0 ${f.width} ${f.height}" class="chart" role="img" aria-label="${esc(opts.label)}" font-size="13">` +
    axes(f, yTicks, y, yearTicks(x0, x1), x, tickFormat(opts.unit)) + lines + labels + hover +
    `<rect class="chart-hit" x="${f.left}" y="${f.top}" width="${f.width - f.left - f.right}" height="${f.height - f.top - f.bottom}" fill="transparent"/></svg>`;
  return { svg, meta: { spec: { kind: 'lines', series, opts: { ...opts, frame: undefined } }, kind: 'lines', frame: f, unit: opts.unit, yDomain: [yTicks[0], yTicks.at(-1)!],
    series: series.map(({ key, label, points }) => ({ key, label, points })) } };
}

/** Colonnes autour de zéro (valeurs négatives vers le bas), ligne de référence optionnelle, étiquettes sélectives. */
export function renderColumns(
  points: Point[],
  opts: ColumnsOpts,
): Chart {
  const f = opts.frame ?? { ...FRAME, right: 16 };
  const fmt = (v: number) => formatValue(v, opts.unit);
  const ys = points.map((p) => p.y).concat(opts.reference ? [opts.reference.y] : []);
  const yTicks = niceTicks(Math.min(0, ...ys), Math.max(0, ...ys));
  const y = scale(yTicks[0], yTicks.at(-1)!, f.height - f.bottom, f.top);
  const x0 = points[0].x;
  const x1 = points.at(-1)!.x;
  const band = (f.width - f.left - f.right) / points.length;
  const cx = (v: number) => f.left + (v - x0 + 0.5) * band;
  const w = Math.max(2, band - 2); // 2px d'écart entre colonnes

  const cols = points.map((p) => {
    const top = Math.min(y(p.y), y(0));
    const h = Math.max(1, Math.abs(y(p.y) - y(0)));
    return `<rect x="${(cx(p.x) - w / 2).toFixed(1)}" y="${top.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="2" fill="${opts.color}" data-x="${p.x}"/>`;
  }).join('');
  const anchor = (v: number) => (v === x1 ? 'end' : v === x0 ? 'start' : 'middle');
  const ax = (v: number) => (v === x1 ? cx(v) + w / 2 : v === x0 ? cx(v) - w / 2 : cx(v));
  const labels = points.filter((p) => opts.labelled?.includes(p.x)).map((p) =>
    `<text x="${ax(p.x)}" y="${y(p.y) + (p.y < 0 ? 14 : -6)}" dy="${p.y < 0 ? '0.32em' : '0'}" text-anchor="${anchor(p.x)}" fill="${TEXT}" font-weight="700" class="halo">${esc(fmt(p.y))}</text>`).join('');
  const ref = opts.reference
    ? `<line x1="${f.left}" x2="${f.width - f.right}" y1="${y(opts.reference.y)}" y2="${y(opts.reference.y)}" stroke="${TEXT}" stroke-width="1.5" stroke-dasharray="5 4"/>`
    : ''; // le libellé de la référence est porté par la légende HTML de la figure
  const hover = `<g class="chart-hover" aria-hidden="true" style="display:none"><rect fill="${TEXT}" opacity="0.08" y="${f.top}" height="${f.height - f.top - f.bottom}" width="${band}"/></g>`;

  const svg = `<svg viewBox="0 0 ${f.width} ${f.height}" class="chart" role="img" aria-label="${esc(opts.label)}" font-size="13">` +
    axes(f, yTicks, y, yearTicks(x0, x1), cx, tickFormat(opts.unit)) + hover + cols + ref + labels +
    `<rect class="chart-hit" x="${f.left}" y="${f.top}" width="${f.width - f.left - f.right}" height="${f.height - f.top - f.bottom}" fill="transparent"/></svg>`;
  return { svg, meta: { spec: { kind: 'columns', points, opts: { ...opts, frame: undefined } }, kind: 'columns', frame: f, unit: opts.unit, yDomain: [yTicks[0], yTicks.at(-1)!],
    series: [{ key: 'v', label: opts.seriesLabel, points }] } };
}

/** Cadre adapté à la largeur réelle du conteneur : le texte garde sa taille en pixels. */
export function frameFor(spec: ChartSpec, width: number): Frame {
  const narrow = width < 480;
  const base = spec.kind === 'columns' ? { ...FRAME, right: 16 } : { ...FRAME, right: narrow ? 84 : 96 };
  return { ...base, width: Math.round(width), height: narrow ? 300 : 340, left: 56 };
}

export function renderSpec(spec: ChartSpec, frame: Frame): Chart {
  return spec.kind === 'lines'
    ? renderLines(spec.series, { ...spec.opts, frame })
    : renderColumns(spec.points, { ...spec.opts, frame });
}
