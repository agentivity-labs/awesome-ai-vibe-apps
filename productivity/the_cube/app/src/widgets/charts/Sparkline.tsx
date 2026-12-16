import { useCanvas } from './useCanvas';

export function Sparkline({
  data,
  color = '#0EA5E9',
  height = 36,
}: {
  data: number[];
  color?: string;
  height?: number;
}) {
  const ref = useCanvas(
    (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      if (data.length < 2) return;
      const min = Math.min(...data);
      const max = Math.max(...data);
      const range = max - min || 1;
      const pad = 3;
      const stepX = (w - pad * 2) / (data.length - 1);
      const points = data.map((v, i) => ({
        x: pad + i * stepX,
        y: pad + (1 - (v - min) / range) * (h - pad * 2),
      }));

      ctx.beginPath();
      ctx.moveTo(points[0].x, points[0].y);
      for (let i = 1; i < points.length; i++) ctx.lineTo(points[i].x, points[i].y);
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.75;
      ctx.lineJoin = 'round';
      ctx.stroke();

      const last = points[points.length - 1];
      ctx.beginPath();
      ctx.arc(last.x, last.y, 2.5, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
    },
    [data, color, height],
  );

  return <canvas ref={ref} height={height} style={{ display: 'block', width: '100%' }} />;
}
