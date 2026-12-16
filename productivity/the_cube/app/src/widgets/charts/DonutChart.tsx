import { useCanvas } from './useCanvas';

export function DonutChart({
  segments,
  centerLabel,
  centerValue,
}: {
  segments: { label: string; value: number; color: string }[];
  centerLabel: string;
  centerValue: string;
}) {
  const total = segments.reduce((s, seg) => s + seg.value, 0);

  const ref = useCanvas(
    (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      const cx = w / 2;
      const cy = h / 2;
      const r = Math.min(w, h) / 2 - 10;
      const thickness = r * 0.32;

      let start = -Math.PI / 2;
      segments.forEach((seg) => {
        const angle = (seg.value / total) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(cx, cy, r - thickness / 2, start, start + angle);
        ctx.lineWidth = thickness;
        ctx.strokeStyle = seg.color;
        ctx.lineCap = 'butt';
        ctx.stroke();
        start += angle;
      });

      ctx.fillStyle = '#12141C';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '700 20px Bricolage Grotesque, sans-serif';
      ctx.fillText(centerValue, cx, cy - 6);
      ctx.font = '600 11px Manrope, sans-serif';
      ctx.fillStyle = '#8F97A6';
      // The label must fit inside the ring: shorten it with an ellipsis when it would cross it.
      const room = 2 * (r - thickness / 2) - 12;
      let label = centerLabel;
      while (label.length > 3 && ctx.measureText(label).width > room) label = label.slice(0, -2);
      ctx.fillText(label === centerLabel ? label : label.trimEnd() + '…', cx, cy + 14);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
    },
    [segments, centerLabel, centerValue],
  );

  return <canvas ref={ref} height={160} style={{ display: 'block', width: '100%' }} />;
}
