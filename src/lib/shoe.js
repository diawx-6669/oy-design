/* A sneaker in side view, drawn as line art (viewBox 0 0 600 330). The patch sits on the quarter panel. */
export const SHOE = {
  viewBox: '0 0 600 330',
  lines: [
    /* midsole + outsole */
    'M50 236 C40 250 44 270 70 274 L534 274 C560 274 578 262 574 244 C571 230 556 226 536 226 L64 228',
    'M60 258 L548 258',
    /* upper */
    'M66 228 C52 190 48 140 58 114 C64 98 84 92 106 97 C142 104 172 117 198 112 C206 92 212 74 224 66 C238 59 254 63 258 76 C264 96 302 118 342 134 C402 157 472 171 522 188 C554 198 570 214 568 232',
    /* heel tab and collar */
    'M58 114 C55 150 58 192 72 226',
    'M106 97 C110 112 150 126 196 124',
    /* tongue line */
    'M224 66 C230 90 246 108 262 118',
    /* toe cap */
    'M470 172 C470 196 488 214 520 222',
  ],
  laces: [
    'M262 92 L292 112', 'M288 98 L262 116',
    'M296 108 L326 128', 'M322 112 L296 130',
    'M332 122 L362 142', 'M358 126 L332 144',
  ],
  stitch: 'M86 214 C150 204 232 194 302 200 C362 204 424 210 520 216',
  patch: { cx: 300, cy: 167, r: 44 },
};

export function shoeSVG({ patchSvg = '', id = 'shoe' } = {}) {
  const { cx, cy, r } = SHOE.patch;
  return `<svg viewBox="${SHOE.viewBox}" aria-hidden="true" focusable="false">
  <defs><clipPath id="${id}-clip"><circle cx="${cx}" cy="${cy}" r="${r}"/></clipPath></defs>
  <g class="shoe-draw">${SHOE.lines.map((d) => `<path class="shoe-line" d="${d}"/>`).join('')}${SHOE.laces.map((d) => `<path class="shoe-line shoe-lace" d="${d}"/>`).join('')}</g>
  <path class="shoe-stitch" d="${SHOE.stitch}"/>
  <g class="shoe-patch" style="transform-origin:${cx}px ${cy}px">
    <circle cx="${cx}" cy="${cy + 3}" r="${r}" fill="rgba(0,0,0,.28)"/>
    <g clip-path="url(#${id}-clip)"><circle cx="${cx}" cy="${cy}" r="${r}" class="shoe-patch-bg"/>
      <g transform="translate(${cx} ${cy}) scale(${(r * 1.25) / 500})">${patchSvg}</g></g>
  </g>
</svg>`;
}
