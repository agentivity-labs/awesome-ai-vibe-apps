import { useCanvas } from './useCanvas';

export function TrendLineChart({ data, min, max }: { data: number[]; min: number; max: number }) {
  const ref = useCanvas(
    (ctx, w, h) => {
      const pad = { l: 28, r: 10, t: 14, b: 22 };
      const xAt = (i: number) => pad.l + (i / (data.length - 1)) * (w - pad.l - pad.r);
      const yAt = (v: number) => h - pad.b - ((v - min) / (max - min)) * (h - pad.t - pad.b);

      ctx.clearRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(16,24,40,0.07)';
      ctx.lineWidth = 1;
      ctx.font = '10px Manrope, sans-serif';
      ctx.fillStyle = '#8F97A6';
      for (let g = 0; g <= 3; g++) {
        const v = min + ((max - min) * g) / 3;
        const y = yAt(v);
        ctx.beginPath();
        ctx.moveTo(pad.l, y);
        ctx.lineTo(w - pad.r, y);
        ctx.stroke();
        ctx.fillText(Math.abs(max) >= 10000 ? new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 2 }).format(v) : v.toLocaleString('en', { maximumFractionDigits: 1 }), 0, y + 3);
      }

      const grad = ctx.createLinearGradient(0, pad.t, 0, h - pad.b);
      grad.addColorStop(0, 'rgba(14,165,233,.22)');
      grad.addColorStop(1, 'rgba(14,165,233,0)');
      ctx.beginPath();
      ctx.moveTo(xAt(0), yAt(data[0]));
      data.forEach((v, i) => i > 0 && ctx.lineTo(xAt(i), yAt(v)));
      ctx.lineTo(xAt(data.length - 1), h - pad.b);
      ctx.lineTo(xAt(0), h - pad.b);
      ctx.closePath();
      ctx.fillStyle = grad;
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(xAt(0), yAt(data[0]));
      data.forEach((v, i) => i > 0 && ctx.lineTo(xAt(i), yAt(v)));
      ctx.strokeStyle = '#0EA5E9';
      ctx.lineWidth = 2.5;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.stroke();

      const lastX = xAt(data.length - 1),
        lastY = yAt(data[data.length - 1]);
      ctx.beginPath();
      ctx.arc(lastX, lastY, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = '#FF3D81';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#FFFFFF';
      ctx.stroke();
    },
    [data, min, max],
  );

  return <canvas ref={ref} height={190} style={{ display: 'block', width: '100%' }} />;
}
