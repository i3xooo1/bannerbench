export const limit = (value, low, high, fallback) => {
  const n = value === '' || value == null ? NaN : Number(value);
  return Number.isFinite(n) ? Math.max(low, Math.min(high, n)) : fallback;
};

export const layouts = ['Row', 'Column', 'Grid', 'Staggered', 'Ring', 'Concentric'];
export const fonts = ['Georgia', 'Arial', 'Verdana', 'Trebuchet MS', 'Times New Roman', 'Courier New'];
export const patterns = ['Horizontal', 'Vertical', 'Diagonal', 'Canton', 'Chevron', 'Cross', 'Nordic cross', 'Saltire', 'Quarters', 'Diamond', 'Border'];
export const shapeDefaults = {taper: 70, depth: 24, tails: 1, gap: 0, round: 8};
export const gridDefaults = {visible: false, columns: 6, rows: 4, diagonal: false, color: '#267ade', width: 1, opacity: 55, snap: false, snapGrid: true, snapObjects: true, snapEdges: true};

export const repeatFields = {
  rows: ['Rows', 1, 24, 3, 1], columns: ['Columns', 1, 24, 3, 1], count: ['Copies', 1, 144, 12, 1],
  rings: ['Rings', 1, 8, 2, 1], gapX: ['Horizontal spacing (%)', 0, 100, 11, .1], gapY: ['Vertical spacing (%)', 0, 100, 14, .1],
  width: ['Field width (%)', 1, 200, 100, 1], height: ['Field height (%)', 1, 200, 100, 1],
  radius: ['Radius (%)', 0, 100, 28, .1], ringGap: ['Ring spacing (%)', 0, 100, 14, .1],
  size: ['Symbol size (%)', 1, 120, 12, .1], angle: ['Start angle (°)', -360, 360, -90, 1],
  rotation: ['Each symbol rotation (°)', -360, 360, 0, 1], curve: ['Curve (%)', -100, 100, 0, 1],
};
export const generatorFields = {
  star: {points: ['Points', 3, 32, 5, 1], inset: ['Inner radius (%)', 5, 95, 46, 1]},
  star8: {points: ['Points', 3, 32, 8, 1], inset: ['Inner radius (%)', 5, 95, 46, 1]},
  sun: {rays: ['Rays', 3, 40, 16, 1], disc: ['Disc diameter (%)', 5, 90, 52, 1], gap: ['Ray gap (%)', 0, 45, 9, 1], rayWidth: ['Ray width (%)', 10, 98, 70, 1]},
  crescent: {cutout: ['Cutout diameter (%)', 25, 125, 86, 1], offset: ['Cutout offset (%)', 0, 95, 38, 1], starSize: ['Inset star size (%)', 0, 80, 0, 1], starX: ['Inset star X (%)', -100, 100, 35, 1], starY: ['Inset star Y (%)', -100, 100, 0, 1]},
  cross: {thickness: ['Arm thickness (%)', 5, 90, 26, 1]},
  polygon: {sides: ['Sides', 3, 24, 6, 1]},
};

export function readFields(raw, fields) {
  return Object.fromEntries(Object.entries(fields).map(([key, [, low, high, initial, step]]) => {
    const value = limit(raw?.[key], low, high, initial);
    return [key, step === 1 ? Math.round(value) : value];
  }));
}

export function repeatSettings(raw) {
  const settings = {...readFields(raw, repeatFields), layout: layouts.includes(raw?.layout) ? raw.layout : 'Grid', follow: raw?.follow === true};
  if (settings.layout==='Concentric') settings.count=Math.min(settings.count,Math.floor(600/settings.rings));
  return settings;
}

export function repeatPositions(settings, w, h) {
  const {layout, rows, columns, count, rings, gapX, gapY, radius, ringGap, angle, curve, rotation, follow} = settings;
  const points = [];
  const short = Math.min(w, h);
  if (layout === 'Ring' || layout === 'Concentric') {
    const ringCount = layout === 'Concentric' ? rings : 1;
    for (let ring = 0; ring < ringCount; ring++) {
      const r = (radius + ring * ringGap) * short / 100;
      for (let i = 0; i < count; i++) {
        const a = angle + i * 360 / count;
        const t = a * Math.PI / 180;
        points.push([Math.cos(t) * r, Math.sin(t) * r, rotation + (follow ? a + 90 : 0)]);
      }
    }
  } else {
    const rowCount = layout === 'Row' ? 1 : rows;
    const columnCount = layout === 'Column' ? 1 : columns;
    const dx = w * gapX / 100;
    const dy = h * gapY / 100;
    const stagger = layout === 'Staggered' && rowCount > 1;
    for (let row = 0; row < rowCount; row++) {
      for (let col = 0; col < columnCount; col++) {
        const x = (col - (columnCount - 1) / 2 + (stagger ? (row % 2 ? .25 : -.25) : 0)) * dx;
        const t = columnCount === 1 ? 0 : x / ((columnCount - 1) * dx / 2 || 1);
        const bend = curve * h / 500;
        const tilt = Math.atan2(2 * bend * t, (columnCount - 1) * dx / 2 || 1) * 180 / Math.PI;
        points.push([x, (row - (rowCount - 1) / 2) * dy + bend * (t * t - .5), rotation + (follow ? tilt : 0)]);
      }
    }
  }
  const sx = settings.width / 100;
  const sy = settings.height / 100;
  return points.map(([x, y, a]) => [x * sx, y * sy, a]);
}

export function radial(count, outer, inner = outer) {
  return Array.from({length: count * 2}, (_, i) => {
    const a = Math.PI * i / count - Math.PI / 2;
    const r = i % 2 ? inner : outer;
    return `${(Math.cos(a) * r).toFixed(3)},${(Math.sin(a) * r).toFixed(3)}`;
  }).join(' ');
}

export function silhouettePath(shape, w, h, options = shapeDefaults) {
  if (shape === 'circle') return `M0 ${h/2}a${w/2} ${h/2} 0 1 0 ${w} 0a${w/2} ${h/2} 0 1 0 ${-w} 0Z`;
  if (shape === 'diamond') return `M${w/2} 0 ${w} ${h/2} ${w/2} ${h} 0 ${h/2}Z`;
  if (shape === 'shield') return `M0 0H${w}V${h*.35}Q${w} ${h*.76} ${w/2} ${h}Q0 ${h*.76} 0 ${h*.35}Z`;
  if (shape === 'rounded') {
    const r = Math.min(w,h) * options.round / 100;
    return `M${r} 0H${w-r}Q${w} 0 ${w} ${r}V${h-r}Q${w} ${h} ${w-r} ${h}H${r}Q0 ${h} 0 ${h-r}V${r}Q0 0 ${r} 0Z`;
  }
  if (shape === 'pennant') {
    const start=w*options.taper/100;
    return `M0 0H${start}L${w} ${h/2} ${start} ${h}H0Z`;
  }
  if (shape === 'tapered') return `M0 0H${w*options.taper/100}L${w} ${h*options.depth/200}V${h*(1-options.depth/200)}L${w*options.taper/100} ${h}H0Z`;
  if (shape === 'swallowtail' || shape === 'banner') {
    const tails = shape === 'banner' ? Math.max(2, options.tails) : options.tails;
    const step = h / tails;
    const gap = Math.min(step * .46, h * options.gap / 100);
    const notch = w * (1 - options.depth / 100);
    let d = `M0 0H${w}`;
    for (let i = 0; i < tails; i++) {
      d += `L${notch} ${(i+.5)*step}L${w} ${(i+1)*step-gap}`;
      if (i < tails - 1) d += `L${notch} ${(i+1)*step}L${w} ${(i+1)*step+gap}`;
    }
    return d + `L${w} ${h}H0Z`;
  }
  return `M0 0H${w}V${h}H0Z`;
}

export function guidesMarkup(grid, w, h, lines) {
  const overlay = [];
  if (grid?.visible) {
    for (let i = 1; i < grid.columns; i++) overlay.push(`M${w*i/grid.columns} 0V${h}`);
    for (let i = 1; i < grid.rows; i++) overlay.push(`M0 ${h*i/grid.rows}H${w}`);
    if (grid.diagonal) overlay.push(`M0 0L${w} ${h}M${w} 0L0 ${h}`);
  }
  const base = overlay.length ? `<path d="${overlay.join(' ')}" stroke="${grid.color}" stroke-opacity="${grid.opacity/100}" stroke-width="${grid.width}" vector-effect="non-scaling-stroke" fill="none"/>` : '';
  if (!lines) return base;
  const smart = [lines.x == null ? '' : `M${lines.x} 0V${h}`, lines.y == null ? '' : `M0 ${lines.y}H${w}`].join(' ');
  return base + `<path d="${smart}" stroke="#00dbf5" stroke-width="1.4" vector-effect="non-scaling-stroke" stroke-dasharray="5 3" fill="none"/>`;
}
