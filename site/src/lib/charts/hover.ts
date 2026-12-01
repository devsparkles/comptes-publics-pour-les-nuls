/**
 * Calque de survol générique (navigateur) : réglette + infobulle pour les figures [data-chart].
 * Le figure porte les ChartMeta du rendu dans <script type="application/json">.
 */
import { formatValue } from '../format';
import { frameFor, renderSpec, type ChartMeta } from './svg';

const metaOf = (figure: HTMLElement): ChartMeta =>
  JSON.parse(figure.querySelector('script[type="application/json"]')!.textContent!);

/** Redessine le graphique à la largeur réelle de son conteneur (le SVG du build sert sans JavaScript). */
function fit(figure: HTMLElement): void {
  const meta = metaOf(figure);
  const width = figure.querySelector<HTMLElement>('.chart-wrap')!.clientWidth;
  if (!width || Math.abs(width - meta.frame.width) < 2) return;
  const chart = renderSpec(meta.spec, frameFor(meta.spec, width));
  figure.querySelector('svg')!.outerHTML = chart.svg;
  figure.querySelector('script[type="application/json"]')!.textContent = JSON.stringify(chart.meta);
}

const observed = new WeakSet<HTMLElement>();

export function attachHover(figure: HTMLElement): void {
  fit(figure);
  if (!observed.has(figure)) {
    observed.add(figure);
    let timer: number | undefined;
    window.addEventListener('resize', () => {
      clearTimeout(timer);
      timer = window.setTimeout(() => attachHover(figure), 150);
    });
  }
  const data = metaOf(figure);
  const svg = figure.querySelector('svg')!;
  const hover = svg.querySelector<SVGGElement>('.chart-hover')!;
  const tip = figure.querySelector<HTMLElement>('.chart-tip')!;
  const { frame: f, series, kind } = data;
  const allX = series.flatMap((s) => s.points.map((p) => p.x));
  const x0 = Math.min(...allX);
  const x1 = Math.max(...allX);
  const xs = Array.from({ length: x1 - x0 + 1 }, (_, i) => x0 + i);
  const plotW = f.width - f.left - f.right;
  const band = plotW / xs.length;
  const xPos = (v: number) => (kind === 'columns' ? f.left + (v - x0 + 0.5) * band : f.left + ((v - x0) / (x1 - x0)) * plotW);
  const yPos = (v: number) => f.height - f.bottom - ((v - data.yDomain[0]) / (data.yDomain[1] - data.yDomain[0])) * (f.height - f.top - f.bottom);

  function show(clientX: number) {
    const box = svg.getBoundingClientRect();
    const vx = ((clientX - box.left) / box.width) * f.width;
    const year = kind === 'columns'
      ? x0 + Math.min(xs.length - 1, Math.max(0, Math.floor((vx - f.left) / band)))
      : Math.round(x0 + ((vx - f.left) / plotW) * (x1 - x0));
    const clamped = Math.min(x1, Math.max(x0, year));
    const px = xPos(clamped);
    hover.style.display = '';
    const line = hover.querySelector('line');
    if (line) { line.setAttribute('x1', String(px)); line.setAttribute('x2', String(px)); }
    const rect = hover.querySelector('rect');
    if (rect) rect.setAttribute('x', String(px - band / 2));
    const rows = series.map((s) => {
      const p = s.points.find((pt) => pt.x === clamped);
      const dot = hover.querySelector<SVGCircleElement>(`circle[data-key="${CSS.escape(s.key)}"]`);
      if (dot) {
        dot.style.display = p ? '' : 'none';
        if (p) { dot.setAttribute('cx', String(px)); dot.setAttribute('cy', String(yPos(p.y))); }
      }
      return p ? `<span>${s.label}&nbsp;: <strong>${formatValue(p.y, data.unit)}</strong></span>` : '';
    }).join('');
    tip.innerHTML = `<strong>${clamped}</strong>${rows}`;
    tip.hidden = false;
    const left = (px / f.width) * box.width;
    tip.style.left = `${Math.min(box.width - tip.offsetWidth, Math.max(0, left - tip.offsetWidth / 2))}px`;
  }

  function hide() { hover.style.display = 'none'; tip.hidden = true; }

  svg.addEventListener('pointermove', (e) => show(e.clientX));
  svg.addEventListener('pointerdown', (e) => show(e.clientX));
  svg.addEventListener('pointerleave', hide);
}
