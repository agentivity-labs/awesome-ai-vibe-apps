import { useCanvas } from './useCanvas';

export function DotMatrixBars({
  items,
  max,
  unit = '%',
}: {
  items: { label: string; value: number }[];
  max: number;
  unit?: string;
}) {
  const ref = useCanvas(
    (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      const pad = { l: 10, r: 10, t: 22, b: 22 };
      const gap = 20;
      const rows = 9;
      const colW = (w - pad.l - pad.r - gap * (items.length - 1)) / items.length;
      const rowH = (h - pad.t - pad.b) / rows;
      const dotR = Math.min(colW / 2, rowH / 2) * 0.42;
      ctx.font = '700 11px Manrope, sans-serif';
      items.forEach((item, i) => {
        const x = pad.l + i * (colW + gap);
        const filled = Math.round((item.value / max) * rows);
        for (let row = 0; row < rows; row++) {
          const cy = h - pad.b - rowH * row - rowH / 2;
          const isFilled = row < filled;
          ctx.beginPath();
          ctx.arc(x + colW / 2, cy, dotR, 0, Math.PI * 2);
          if (isFilled) {
            const t = row / Math.max(filled - 1, 1);
            ctx.fillStyle = row === filled - 1 ? '#FF3D81' : t > 0.6 ? '#0EA5E9' : '#7DD3FC';
          } else {
            ctx.fillStyle = 'rgba(16,24,40,0.09)';
          }
          ctx.fill();
        }
        ctx.fillStyle = '#12141C';
        ctx.textAlign = 'center';
        const n = Number.isInteger(item.value) || Math.abs(item.value) >= 100 ? Math.round(item.value).toLocaleString('en') : item.value.toLocaleString('en', { maximumFractionDigits: 2 });
        const label = !unit ? n : unit === '%' ? `${n}%` : /^[€$£]$/.test(unit) ? `${unit}${n}` : `${n} ${unit}`;
        ctx.fillText(label, x + colW / 2, h - pad.b - rowH * filled - 10);
        ctx.font = '600 11px Manrope, sans-serif';
        ctx.fillStyle = '#8F97A6';
        ctx.fillText(item.label, x + colW / 2, h - 6);
        ctx.font = '700 11px Manrope, sans-serif';
      });
      ctx.textAlign = 'left';
    },
    [items, max, unit],
  );

  return <canvas ref={ref} height={150} style={{ display: 'block', width: '100%' }} />;
}
