'use client';

import { CSSProperties } from 'react';

export type TooltipRow = {
  swatch?: string;
  label: string;
  value: string;
  valueClass?: string;
};

/* The `.tip*` rules live in each page's own CSS module (identical copies in
   indexpage.module.css and stockpage.module.css), next to the `.pos`/`.neg`
   classes callers pass as `valueClass` — so the page hands its module in. */
type TooltipStyles = { readonly [key: string]: string };

/* HTML tooltip overlay (real typography — SVG text would scale with the
   viewBox and become unreadable at narrow widths). Positioned inside the
   `.chartWrap` relative wrapper via viewBox FRACTIONS so it stays correct
   through resizes. Flips sides past the horizontal midpoint so it never
   overflows the card. Optional `yFrac` pins it near the hovered row (tall
   charts like the sector bars); omitted → the CSS default top: 8px. */
export default function ChartTooltip({
  styles: s,
  xFrac,
  yFrac,
  title,
  rows,
}: {
  styles: TooltipStyles;
  xFrac: number;
  yFrac?: number;
  title: string;
  rows: TooltipRow[];
}) {
  const flip = xFrac > 0.5;
  const style: CSSProperties = flip
    ? { right: `calc(${((1 - xFrac) * 100).toFixed(2)}% + 12px)` }
    : { left: `calc(${(xFrac * 100).toFixed(2)}% + 12px)` };
  if (yFrac !== undefined) {
    style.top = `calc(${(yFrac * 100).toFixed(2)}% - 14px)`;
  }
  return (
    <div className={s.tip} style={style}>
      <div className={s.tipTitle}>{title}</div>
      {rows.map((r, i) => (
        <div key={i} className={s.tipRow}>
          {r.swatch && <span className={s.tipSwatch} style={{ background: r.swatch }} />}
          <span className={s.tipLabel}>{r.label}</span>
          <span className={`${s.tipValue} ${r.valueClass ?? ''}`}>{r.value}</span>
        </div>
      ))}
    </div>
  );
}
