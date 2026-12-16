import { useCanvas } from './useCanvas';

export function AnomalyChart({
  data,
  anomalyIndex,
  min,
  max,
}: {
  data: number[];
  anomalyIndex: number;
  min: number;
  max: number;
}) {
  const ref = useCanvas(
    (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      const pad = { l: 10, r: 10, t: 16, b: 24 };
      const plotW = w - pad.l - pad.r;
      const plotH = h - pad.t - pad.b;
      const range = max - min || 1;
      const stepX = plotW / (data.length - 1);
      const points = data.map((v, i) => ({
        x: pad.l + i * stepX,
        y: pad.t + (1 - (v - min) / range) * plotH,
      }));

      ctx.strokeStyle = 'rgba(16,24,40,0.08)';
      ctx.lineWidth = 1;
      for (let i = 0; i <= 3; i++) {
        const y = pad.t + (plotH / 3) * i;
        ctx.beginPath();
        ctx.moveTo(pad.l, y);
        ctx.lineTo(w - pad.r, y);
        ctx.stroke();
      }

      const band = plotH * 0.22;
      const bandY = pad.t + plotH / 2 - band / 2;
      ctx.fillStyle = 'rgba(14,165,233,0.08)';
      ctx.fillRect(pad.l, bandY, plotW, band);

      ctx.beginPath();
      ctx.moveTo(points[0].x, points[0].y);
      for (let i = 1; i < points.length; i++) ctx.lineTo(points[i].x, points[i].y);
      ctx.strokeStyle = '#0EA5E9';
      ctx.lineWidth = 2.25;
      ctx.lineJoin = 'round';
      ctx.stroke();

      points.forEach((p, i) => {
        if (i === anomalyIndex) return;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 2.25, 0, Math.PI * 2);
        ctx.fillStyle = '#0EA5E9';
        ctx.fill();
      });

      const spike = points[anomalyIndex];
      if (spike) {
        ctx.beginPath();
        ctx.arc(spike.x, spike.y, 14, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,61,129,0.14)';
        ctx.fill();
        ctx.beginPath();
        ctx.arc(spike.x, spike.y, 5, 0, Math.PI * 2);
        ctx.fillStyle = '#FF3D81';
        ctx.fill();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    },
    [data, anomalyIndex, min, max],
  );

  return <canvas ref={ref} height={180} style={{ display: 'block', width: '100%' }} />;
}
