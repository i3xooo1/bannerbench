const colors = ['#253e99', '#f9eee0', '#ed714e', '#15234a', '#f4bc55', '#23755a', '#812b4b'];
export const silhouettes = ['rectangle', 'swallowtail', 'pennant', 'diamond', 'circle', 'shield'];
export const ratios = ['3:2', '2:1', '5:3', '4:3', '1:1'];
export const fields = {
  'Horizontal halves': ['h2', 'horizontal', 2],
  'Horizontal tricolor': ['h3', 'horizontal', 3],
  'Vertical halves': ['v2', 'vertical', 2],
  'Vertical tricolor': ['v3', 'vertical', 3],
  'Five stripes': ['h5', 'horizontal', 5],
  'Eight stripes': ['h8', 'horizontal', 8],
  'Thirteen stripes': ['h13', 'horizontal', 13],
  'Diagonal halves': ['diag', 'diagonal', 2],
  'Nordic cross': ['nordic', 'nordic', 1],
  'Centered cross': ['cross', 'crossfield', 1],
  'Diagonal cross': ['saltire', 'saltire', 1],
  'Hoist triangle': ['chevron', 'chevron', 1],
  'Quarter': ['quarter', 'quarter', 1],
  'Canton': ['canton', 'canton', 1],
  'Union canton': ['union', 'union', 1],
  'Diamond field': ['diamondfield', 'diamondfield', 1],
};
export const shapes = {
  Circle: 'circle', Rectangle: 'rectangle', Triangle: 'triangle',
  Diamond: 'diamond', Hexagon: 'hexagon', Ring: 'ring',
};
export const symbols = {
  Star: 'star', Sun: 'sun', Crescent: 'crescent', Cross: 'cross',
  'Compass rose': 'compass', 'Eight-point star': 'star8', Mountain: 'mountain',
  'Fleur-de-lis': 'fleur', Leaf: 'leaf', 'Lightning bolt': 'bolt',
};
const fieldTypes = new Set(Object.values(fields).map(([type]) => type));
const shapeTypes = new Set([...Object.values(shapes), ...Object.values(symbols), 'text', 'image']);
export const color = (value, fallback = '#ffffff') => /^#[a-f\d]{6}$/i.test(value) ? value : fallback;
export const num = (value, min, max, fallback) => {
  const parsed = typeof value === 'number' || typeof value === 'string' && value.trim() ? Number(value) : NaN;
  return Number.isFinite(parsed) ? Math.min(max, Math.max(min, parsed)) : fallback;
};
export const uid = () => crypto.randomUUID();
const validImage = /^data:image\/(?:png|jpeg|webp);base64,[a-zA-Z0-9+/]+={0,2}$/;
export const escapes = (value) => String(value).replace(/[&<>"']/g, (character) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[character]);
export const clone = (document) => structuredClone(document);
export function blank() {
  return { title: 'Untitled flag', ratio: '3:2', customWidth: 3, customHeight: 2,
    silhouette: 'rectangle', background: '#fff4e3', transparent: false, layers: [] };
}
export function field(name, fills = colors) {
  const [type, , count] = fields[name];
  return { id: uid(), name, type, colors: Array.from({length: count}, (_, i) => fills[i % fills.length]), opacity: 100, hidden: false };
}
export function object(name, type, fill = colors[1], x = 50, y = 50, size = 32, rotation = 0) {
  return { id: uid(), name, type, colors: [fill], x, y, size, rotation, opacity: 100, hidden: false };
}
const f = field;
const o = object;
function design(title, background, layers, extra = {}) {
  return { ...blank(), title, background, layers, ...extra };
}
export const templates = [
  design('Breakwater', '#263e9b', [f('Diagonal halves', ['#263e9b', '#17264d']), f('Hoist triangle', ['#ef6d4c']), o('Compass rose', 'compass', '#fff1dd', 35, 50, 51)]),
  design('Solstice', '#f6bd53', [f('Horizontal halves', ['#c7472f', '#f6bd53']), o('Sun', 'sun', '#fff0d8', 50, 50, 58)]),
  design('Evergreen', '#194f44', [f('Nordic cross', ['#ede4bc']), o('Star', 'star', '#ede4bc', 76, 24, 21)]),
  design('Signal', '#f75749', [f('Vertical tricolor', ['#ee6a47', '#fff0d7', '#20284e']), o('Diamond', 'diamond', '#242c52', 50, 50, 40)]),
  design('Blue Hour', '#222950', [f('Horizontal tricolor', ['#252952', '#71589e', '#f19b79']), o('Crescent', 'crescent', '#fff2dd', 71, 31, 36)]),
  design('Harbor', '#226880', [f('Diagonal cross', ['#fff2d3']), o('Circle', 'circle', '#bd4739', 50, 50, 26)]),
  design('Japan', '#ffffff', [o('Sun disc', 'circle', '#bc002d', 50, 50, 60)]),
  design('France', '#ffffff', [f('Vertical tricolor', ['#002395', '#ffffff', '#ed2939'])]),
  design('Italy', '#ffffff', [f('Vertical tricolor', ['#009246', '#ffffff', '#ce2b37'])]),
  design('Ireland', '#ffffff', [f('Vertical tricolor', ['#169b62', '#ffffff', '#ff883e'])], {ratio:'2:1'}),
  design('Germany', '#000000', [f('Horizontal tricolor', ['#000000', '#dd0000', '#ffce00'])], {ratio:'5:3'}),
  design('Ukraine', '#0057b7', [f('Horizontal halves', ['#0057b7', '#ffd700'])]),
  design('Netherlands', '#ffffff', [f('Horizontal tricolor', ['#ae1c28', '#ffffff', '#21468b'])]),
  design('Aurora', '#6b2b59', [f('Diamond field', ['#edb261']), o('Mountain', 'mountain', '#362050', 50, 52, 61)], {silhouette:'swallowtail'}),
  design('Canada', '#ffffff', [f('Vertical tricolor', ['#d80621', '#ffffff', '#d80621']), o('Leaf', 'leaf', '#d80621', 50, 50, 58)], {ratio:'2:1'}),
  design('Brazil', '#009c3b', [f('Diamond field', ['#ffdf00']), o('Blue globe', 'circle', '#002776', 50, 50, 37)]),
  design('Argentina', '#ffffff', [f('Horizontal tricolor', ['#74acdf', '#ffffff', '#74acdf']), o('Sun', 'sun', '#f6b40e', 50, 50, 24)]),
  design('Peru', '#ffffff', [f('Vertical tricolor', ['#d91023', '#ffffff', '#d91023'])]),
  design('Colombia', '#fcd116', [f('Eight stripes', ['#fcd116', '#fcd116', '#fcd116', '#fcd116', '#003893', '#003893', '#ce1126', '#ce1126'])]),
  design('Sweden', '#006aa7', [f('Nordic cross', ['#fecc02'])], {ratio:'5:3'}),
  design('Denmark', '#c60c30', [f('Nordic cross', ['#ffffff'])]),
  design('Poland', '#ffffff', [f('Horizontal halves', ['#ffffff', '#dc143c'])], {ratio:'5:3'}),
  design('Ghana', '#fcd116', [f('Horizontal tricolor', ['#ce1126', '#fcd116', '#006b3f']), o('Black star', 'star', '#101010', 50, 50, 31)]),
  design('Nigeria', '#ffffff', [f('Vertical tricolor', ['#008751', '#ffffff', '#008751'])], {ratio:'2:1'}),
  design('Guinea', '#fcd116', [f('Vertical tricolor', ['#ce1126', '#fcd116', '#009460'])]),
  design('Mali', '#fcd116', [f('Vertical tricolor', ['#14b53a', '#fcd116', '#ce1126'])]),
  design('Bangladesh', '#006a4e', [o('Red disc', 'circle', '#f42a41', 45, 50, 60)], {ratio:'5:3'}),
  design('Indonesia', '#ffffff', [f('Horizontal halves', ['#ce1126', '#ffffff'])]),
  design('Thailand', '#a51931', [f('Eight stripes', ['#a51931', '#ffffff', '#2d2a4a', '#2d2a4a', '#2d2a4a', '#2d2a4a', '#ffffff', '#a51931'])]),
  design('Palau', '#4aadd6', [o('Gold disc', 'circle', '#ffde00', 42, 50, 60)], {ratio:'5:3'}),
  design('Micronesia', '#75b2dd', [
    o('North star', 'star', '#ffffff', 50, 30, 12), o('South star', 'star', '#ffffff', 50, 70, 12),
    o('West star', 'star', '#ffffff', 38, 50, 12), o('East star', 'star', '#ffffff', 62, 50, 12),
  ], {ratio:'custom',customWidth:19,customHeight:10}),
  design('Alabama', '#ffffff', [f('Diagonal cross', ['#b20027'])], {ratio:'1:1'}),
  design('New Mexico', '#ffdb00', [o('Sun', 'sun', '#bd162c', 50, 50, 39)]),
  design('German Empire', '#ffffff', [f('Horizontal tricolor', ['#000000','#ffffff','#d00000'])]),
  design('United States (13 stars)', '#ffffff', [
    f('Thirteen stripes', ['#b31942','#ffffff']),
    f('Union canton', ['#0a3161']),
    ...Array.from({length: 13}, (_, index) => {
      const angle = index * 2 * Math.PI / 13 - Math.PI / 2;
      return o('Star ' + (index + 1), 'star', '#ffffff', 20 + Math.cos(angle) * 8.2, 26.9 + Math.sin(angle) * 15.6, 5.8);
    }),
  ], {ratio:'custom',customWidth:19,customHeight:10}),
];
export const templateRegions = {
  Americas: ['Canada','Brazil','Argentina','Peru','Colombia'],
  Europe: ['Denmark','France','Germany','Ireland','Italy','Netherlands','Poland','Sweden','Ukraine'],
  Africa: ['Ghana','Guinea','Mali','Nigeria'],
  Asia: ['Bangladesh','Indonesia','Japan','Thailand'],
  Oceania: ['Micronesia','Palau'],
  States: ['Alabama','New Mexico'],
  Historical: ['German Empire','United States (13 stars)'],
  Other: ['Aurora','Blue Hour','Breakwater','Evergreen','Harbor','Signal','Solstice'],
};
export const openingFlag = design('Star-spangled', '#ffffff', [
  f('Eight stripes', ['#af2034','#ffffff','#383664','#af2034','#ffffff','#383664','#af2034','#ffffff']),
  f('Canton', ['#383664']),
  ...[[21.4,5.7],[15.4,12.1],[27.4,12.1],[15.4,25.2],[27.4,25.2],[21.4,31.9]]
    .map(([x,y], index) => o('Star ' + (index + 1), 'star', '#ffcf00', x, y, 4.8)),
], {ratio:'custom',customWidth:19,customHeight:10});
const emblem = (name, fill, x = 50, size = 37) => o(name, symbols[name], fill, x, 50, size);
export const randomStyles = {
  'Real-world': [
    design('Pan-Arab','#ffffff',[f('Horizontal tricolor',['#cc1235','#ffffff','#178544']),f('Hoist triangle',['#101214']),emblem('Star','#ffffff',18,24)]),
    design('Pan-African','#ffd641',[f('Horizontal tricolor',['#087544','#ffd641','#bd1732']),emblem('Star','#202529',50,24)]),
    openingFlag,
    design('Nordic Cross','#10417e',[f('Nordic cross',['#ffffff']),o('Cross','cross','#ba1234',36,50,10)],{ratio:'5:3'}),
    design('Latin America','#ffdb6b',[f('Vertical tricolor',['#034eab','#ffffff','#034eab']),emblem('Sun','#eaa729',50,43)]),
    design('Turkic','#00a9d2',[f('Horizontal tricolor',['#e70d38','#00a9d2','#229057']),emblem('Crescent','#ffffff',48,27)]),
    design('East Asian','#ffffff',[f('Horizontal halves',['#0644a4','#d61a34']),o('Disc','circle','#ffffff',50,50,39)]),
    design('Tricolours','#ffffff',[f('Vertical tricolor',['#0b5ba4','#ffffff','#e33438'])]),
    design('Socialist','#d70c30',[emblem('Star','#ffdf30',28,52)]),
    {...templates.find(({title}) => title === 'Brazil'), title: 'Real flags'},
  ],
  Fiction: [
    design('United Earth','#079bc5',[emblem('Compass rose','#d4f4fb',50,60)]),
    design('Retro-future','#65b9b7',[emblem('Sun','#ff8054',50,75)]),
    design('Megacorps','#0b0c13',[o('Signal','circle','#bdff00',50,50,58)]),
    design('Fantasy','#9d243a',[emblem('Fleur-de-lis','#ffc82e',50,68)]),
    design('Steampunk','#3b3040',[f('Vertical tricolor',['#765337','#3b3040','#765337']),emblem('Eight-point star','#d0a344',50,63)]),
  ],
};
export function randomFlag(styles) {
  const pick = (list) => list[Math.floor(Math.random() * list.length)];
  const style = pick(styles);
  if (style.title === 'Real flags') return clone(pick(templates.filter(({title}) => !templateRegions.Other.includes(title))));
  const next = clone(style);
  next.title = 'Untitled flag';
  const palettes = {
    'Real-world': [['#a71937','#fcfcfc','#13365e'],['#0e6d48','#f7c62f','#ac1a35'],['#16769e','#f3e8d0','#20264f']],
    Fiction: [['#291945','#f9b75b','#52aac5'],['#0c203b','#e8eafa','#31755d'],['#702434','#efb45b','#d3d8d1']],
  };
  const family = randomStyles.Fiction.includes(style) ? 'Fiction' : 'Real-world';
  const palette = pick(palettes[family]);
  const colorMap = new Map();
  const recolor = (fill) => {
    if (!colorMap.has(fill)) colorMap.set(fill, palette[colorMap.size % palette.length]);
    return colorMap.get(fill);
  };
  next.layers.forEach((layer) => { layer.id = uid(); layer.colors = layer.colors.map(recolor); });
  next.background = recolor(next.background);
  return next;
}
export function normalize(raw) {
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.layers) || raw.layers.length > 60) throw new Error('Choose a valid Bannerbench project with at most 60 layers.');
  const doc = blank();
  doc.title = typeof raw.title === 'string' ? raw.title.trim().slice(0, 60) || doc.title : doc.title;
  doc.ratio = [...ratios, 'custom'].includes(raw.ratio) ? raw.ratio : doc.ratio;
  doc.customWidth = num(raw.customWidth, 1, 100, 3);
  doc.customHeight = num(raw.customHeight, 1, 100, 2);
  doc.silhouette = silhouettes.includes(raw.silhouette) ? raw.silhouette : doc.silhouette;
  doc.background = color(raw.background, doc.background);
  doc.transparent = raw.transparent === true;
  doc.layers = raw.layers.map((layer) => {
    if (!layer || !isField(layer) && !shapeTypes.has(layer.type)) throw new Error('The project contains an unsupported layer.');
    const type = layer.type;
    const count = isField(layer) ? Object.values(fields).find(([key]) => key === type)[2] : 1;
    const clean = { ...object(typeof layer.name === 'string' ? layer.name.slice(0, 40) : type, type),
      colors: Array.from({length: count}, (_, i) => color(layer.colors?.[i], colors[i])),
      x: num(layer.x, 0, 100, 50), y: num(layer.y, 0, 100, 50), size: num(layer.size, 1, 160, 32),
      rotation: num(layer.rotation, -360, 360, 0), opacity: num(layer.opacity, 0, 100, 100), hidden: layer.hidden === true };
    if (type === 'image') {
      if (typeof layer.href !== 'string' || layer.href.length > 1_900_000 || !validImage.test(layer.href)) throw new Error('The project contains an unsupported image.');
      clean.href = layer.href;
      clean.aspect = num(layer.aspect, .03, 30, 1);
    }
    if (type === 'text') {
      clean.text = typeof layer.text === 'string' ? layer.text.slice(0, 70) : 'Your text';
      clean.textStyle = ['straight','arched','ring'].includes(layer.textStyle) ? layer.textStyle : 'straight';
    }
    return clean;
  });
  return doc;
}
export const isField = (layer) => fieldTypes.has(layer.type);
export function dimensions(doc) {
  const [rw, rh] = doc.ratio === 'custom' ? [doc.customWidth, doc.customHeight] : doc.ratio.split(':').map(Number);
  const max = doc.ratio === 'custom' ? 1200 : 900;
  return rw >= rh ? [max, Math.max(1, Math.round(max * rh / rw))] : [Math.max(1, Math.round(max * rw / rh)), max];
}
const polygon = (points, fill) => `<polygon points="${points}" fill="${fill}"/>`;
const rect = (x, y, width, height, fill) => `<rect x="${x}" y="${y}" width="${width}" height="${height}" fill="${fill}"/>`;
const circle = (radius, fill) => `<circle r="${radius}" fill="${fill}"/>`;
const path = (data, fill) => `<path d="${data}" fill="${fill}"/>`;
function radial(count, outer, inner = outer) {
  return Array.from({length: count * 2}, (_, i) => {
    const angle = Math.PI * i / count - Math.PI / 2;
    const length = i % 2 ? inner : outer;
    return `${(Math.cos(angle) * length).toFixed(3)},${(Math.sin(angle) * length).toFixed(3)}`;
  }).join(' ');
}
function fieldSVG(layer, w, h) {
  const [a, b] = layer.colors;
  const [, direction, count] = Object.values(fields).find(([key]) => key === layer.type);
  if (direction === 'horizontal') return layer.colors.map((fill, i) => rect(0, h * i / count, w, h / count + (i === count - 1 ? 0 : .12), fill)).join('');
  if (direction === 'vertical') return layer.colors.map((fill, i) => rect(w * i / count, 0, w / count + (i === count - 1 ? 0 : .12), h, fill)).join('');
  if (direction === 'diagonal') return rect(0, 0, w, h, a) + polygon(`0,${h} ${w},0 ${w},${h}`, b);
  if (direction === 'chevron') return polygon(`0,0 ${w * .57},${h / 2} 0,${h}`, a);
  if (direction === 'quarter') return rect(0, 0, w / 2, h / 2, a);
  if (direction === 'canton') return rect(0, 0, w * .4273, h * .375, a);
  if (direction === 'union') return rect(0, 0, w * .4, h * 7 / 13, a);
  if (direction === 'diamondfield') return polygon(`${w / 2},0 ${w},${h / 2} ${w / 2},${h} 0,${h / 2}`, a);
  const thickness = Math.min(w, h) * .15;
  if (direction === 'saltire') return `<path d="M0 0L${w} ${h} M0 ${h}L${w} 0" fill="none" stroke="${a}" stroke-width="${thickness}"/>`;
  const center = (direction === 'nordic' ? .36 : .5) * w;
  return rect(0, (h - thickness) / 2, w, thickness, a) + rect(center - thickness / 2, 0, thickness, h, a);
}
function objectSVG(layer, prefix) {
  const fill = layer.colors[0];
  const type = layer.type;
  if (type === 'circle') return circle(50, fill);
  if (type === 'rectangle') return rect(-50, -35, 100, 70, fill);
  if (type === 'triangle') return polygon('0,-50 49,38 -49,38', fill);
  if (type === 'diamond') return polygon('0,-50 43,0 0,50 -43,0', fill);
  if (type === 'hexagon') return polygon('0,-50 43,-25 43,25 0,50 -43,25 -43,-25', fill);
  if (type === 'star' || type === 'star8') return polygon(radial(type === 'star' ? 5 : 8, 50, 23), fill);
  if (type === 'sun') return polygon(radial(16, 50, 36), fill);
  if (type === 'compass') return polygon(radial(4, 49, 13), fill) + `<circle r="30" fill="none" stroke="${fill}" stroke-width="3"/><circle r="6" fill="${fill}"/>`;
  if (type === 'ring') return `<circle r="40" fill="none" stroke="${fill}" stroke-width="17"/>`;
  if (type === 'crescent') return path('M24 -43A50 50 0 1 0 24 43A46 46 0 0 1 24 -43Z', fill);
  if (type === 'cross') return path('M-13 -50H13V-13H50V13H13V50H-13V13H-50V-13H-13Z', fill);
  if (type === 'mountain') return polygon('-50,34 -19,-12 -9,1 10,-37 50,34', fill);
  if (type === 'bolt') return path('M6 -49L-36 9H-7L-13 49L38 -14H8L20 -49Z', fill);
  if (type === 'leaf') return path('M-45 24Q-49 -32 40 -43Q46 39 -24 39L-42 48L-46 42L-8 9Z', fill);
  if (type === 'fleur') return path('M0 -50C-25 -27 -18 -10 -12 8C-30 -16 -48 -8 -47 11C-46 22 -37 29 -30 22C-40 20 -34 9 -26 12L-13 22H-21V29H-9C-12 39 -20 42 -16 46Q-7 47 0 39Q7 47 16 46C20 42 12 39 9 29H21V22H13L26 12C34 9 40 20 30 22C37 29 46 22 47 11C48 -8 30 -16 12 8C18 -10 25 -27 0 -50Z', fill);
  if (type === 'image') {
    const width = layer.aspect >= 1 ? 100 : 100 * layer.aspect;
    const height = layer.aspect >= 1 ? 100 / layer.aspect : 100;
    return `<image x="${-width / 2}" y="${-height / 2}" width="${width}" height="${height}" href="${layer.href}"/>`;
  }
  const content = escapes(layer.text || '');
  const size = Math.min(40, 150 / Math.max(4, (layer.text || '').length));
  if (layer.textStyle === 'arched' || layer.textStyle === 'ring') {
    const track = prefix + '-' + layer.id;
    const curve = layer.textStyle === 'ring' ? 'M0 43A43 43 0 1 1 0 -43A43 43 0 1 1 0 43' : 'M-49 22Q0 -73 49 22';
    const pathSize = layer.textStyle === 'ring' ? Math.min(18, size * 2.3) : size;
    return `<path id="${track}" d="${curve}" fill="none"/><text fill="${fill}" font-size="${pathSize}" font-family="Georgia, serif" font-weight="bold" text-anchor="middle"><textPath href="#${track}" startOffset="50%">${content}</textPath></text>`;
  }
  return `<text x="0" y="0" fill="${fill}" font-size="${size}" text-anchor="middle" dominant-baseline="central" font-family="Georgia, serif" font-weight="bold">${content}</text>`;
}
function silhouetteSVG(shape, w, h) {
  if (shape === 'swallowtail') return polygon(`0,0 ${w},0 ${w * .76},${h / 2} ${w},${h} 0,${h}`, 'white');
  if (shape === 'pennant') return polygon(`0,0 ${w},${h / 2} 0,${h}`, 'white');
  if (shape === 'diamond') return polygon(`${w / 2},0 ${w},${h / 2} ${w / 2},${h} 0,${h / 2}`, 'white');
  if (shape === 'circle') return `<ellipse cx="${w / 2}" cy="${h / 2}" rx="${w / 2}" ry="${h / 2}"/>`;
  if (shape === 'shield') return path(`M0 0H${w}V${h * .35}Q${w} ${h * .76} ${w / 2} ${h}Q0 ${h * .76} 0 ${h * .35}Z`, 'white');
  return rect(0, 0, w, h, 'white');
}
export function svg(doc, {prefix = 'flag', selected = [], guides = false, interactive = false} = {}) {
  const [w, h] = dimensions(doc);
  const canvas = doc.transparent ? '' : rect(0, 0, w, h, doc.background);
  const selection = [];
  const layers = doc.layers.filter((layer) => !layer.hidden).map((layer) => {
    const target = interactive ? ` data-layer="${layer.id}"` : '';
    const opacity = layer.opacity / 100;
    if (isField(layer)) return `<g${target} opacity="${opacity}">${fieldSVG(layer, w, h)}</g>`;
    const x = w * layer.x / 100;
    const y = h * layer.y / 100;
    const scale = Math.min(w, h) * layer.size / 10000;
    const transform = `translate(${x} ${y}) rotate(${layer.rotation}) scale(${scale})`;
    if (selected.includes(layer.id)) selection.push(`<rect x="-53" y="-53" width="106" height="106" transform="${transform}" fill="none" stroke="#fff" stroke-width="1.5" stroke-dasharray="4 3" vector-effect="non-scaling-stroke" pointer-events="none"/>`);
    return `<g${target} transform="${transform}" opacity="${opacity}">${interactive ? rect(-50, -50, 100, 100, 'transparent') : ''}${objectSVG(layer, prefix)}</g>`;
  }).join('');
  const guidesSVG = guides ? `<path d="M${w / 2} 0V${h} M0 ${h / 2}H${w}" stroke="#fff" stroke-opacity=".8" stroke-width="1.5" stroke-dasharray="7 5" pointer-events="none"/>` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${escapes(doc.title)}"><defs><clipPath id="${prefix}-outline">${silhouetteSVG(doc.silhouette, w, h)}</clipPath></defs><g clip-path="url(#${prefix}-outline)">${canvas}${layers}${guidesSVG}</g>${selection.join('')}</svg>`;
}
