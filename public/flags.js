import {fonts, generatorFields, gridDefaults, guidesMarkup, radial, readFields, repeatPositions, repeatSettings, shapeDefaults, silhouettePath} from './artwork.js';
import {advancedPattern, advancedPatterns, patternColorCount, patterns, stripeModes} from './patterns.js';
import {cleanVector, safeId, vectorColors, vectorMarkup} from './vector.js';

export const MAX_LAYERS = 600;
const colors = ['#003d8f', '#ffffff', '#d84300', '#102752', '#ffd000', '#00843d', '#74133e'];
export const silhouettes = ['rectangle', 'swallowtail', 'pennant', 'diamond', 'circle', 'shield', 'rounded', 'tapered', 'banner'];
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
const shapeTypes = new Set([...Object.values(shapes), ...Object.values(symbols), 'text', 'image', 'repeat', 'polygon', 'pattern', 'vector', 'stroke']);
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
    silhouette: 'rectangle', background: '#ffffff', transparent: false, shapeOptions: {...shapeDefaults}, layers: [] };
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
  design('United States (48 stars)', '#ffffff', [
    f('Thirteen stripes', ['#b31942','#ffffff']), f('Union canton', ['#0a3161']),
    ...Array.from({length:48}, (_,i) =>
      o('Star '+(i+1),'star','#ffffff',(i%8+.5)*5,((Math.floor(i/8)+.5)*7/13/6)*100,4)),
  ], {ratio:'custom',customWidth:19,customHeight:10}),
  design('Granite Reach', '#223747', [f('Diagonal halves',['#223747','#457b79']),
    o('Mountain','mountain','#e8e2cb',50,55,70),o('Star','star','#ffa852',50,28,14)]),
  design('Larkspur', '#4d3c68', [f('Nordic cross',['#ecd7a1']),
    o('Leaf','leaf','#ffebc5',74,25,27)]),
  design('Skyward Republic', '#0e4071', [f('Horizontal halves',['#246990','#0e4071']),
    o('Compass rose','compass','#ffbc4e',50,50,58)]),
  design('Copper Coast', '#265661', [f('Diagonal cross',['#dc9257']),
    o('Sun','sun','#f9d198',50,50,39)]),
  design('Vale of Snow', '#cee3dd', [f('Hoist triangle',['#284b63']),
    o('Eight-point star','star8','#ffe2a2',24,50,36)]),
];
export const templateRegions = {
  Americas: ['Canada','Brazil','Argentina','Peru','Colombia'],
  Europe: ['Denmark','France','Germany','Ireland','Italy','Netherlands','Poland','Sweden','Ukraine'],
  Africa: ['Ghana','Guinea','Mali','Nigeria'],
  Asia: ['Bangladesh','Indonesia','Japan','Thailand'],
  Oceania: ['Micronesia','Palau'],
  States: ['Alabama','New Mexico'],
  Historical: ['German Empire','United States (13 stars)','United States (48 stars)'],
  Fiction: ['Aurora','Blue Hour','Breakwater','Copper Coast','Evergreen','Granite Reach','Harbor','Larkspur','Signal','Skyward Republic','Solstice','Vale of Snow'],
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
  if (style.title === 'Real flags') return clone(pick(templates.filter(({title}) => !templateRegions.Fiction.includes(title))));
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
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.layers) || raw.layers.length > MAX_LAYERS) {
    throw new Error('Choose a valid Glavier project with at most ' + MAX_LAYERS + ' layers.');
  }
  const doc = blank();
  doc.title = typeof raw.title === 'string' ? raw.title.trim().slice(0, 60) || doc.title : doc.title;
  doc.ratio = [...ratios, 'custom'].includes(raw.ratio) ? raw.ratio : doc.ratio;
  doc.customWidth = num(raw.customWidth, 1, 2400, 3);
  doc.customHeight = num(raw.customHeight, 1, 2400, 2);
  doc.silhouette = silhouettes.includes(raw.silhouette) ? raw.silhouette : doc.silhouette;
  doc.background = color(raw.background, doc.background);
  doc.transparent = raw.transparent === true;
  doc.shapeOptions = {
    taper: num(raw.shapeOptions?.taper, 0, 98, doc.silhouette === 'pennant' ? 0 : 70),
    depth: num(raw.shapeOptions?.depth, 1, 95, 24), tails: Math.round(num(raw.shapeOptions?.tails, 1, 8, 1)),
    gap: num(raw.shapeOptions?.gap, 0, 30, 0), round: num(raw.shapeOptions?.round, 0, 50, 8),
  };
  const ids = new Set();
  doc.layers = raw.layers.map((layer) => {
    const next = cleanLayer(layer);
    if (ids.has(next.id)) next.id = uid();
    ids.add(next.id);
    return next;
  });
  return doc;
}

function cleanLayer(layer, source = false) {
  if (!layer || typeof layer !== 'object' || !isField(layer) && !shapeTypes.has(layer.type) ||
      source && !canRepeat(layer)) throw new Error('This project contains an unsupported layer.');
  const {type} = layer;
  const clean = {...object(typeof layer.name === 'string' ? layer.name.slice(0, 60) : type, type),
    id: safeId(layer.id) ? layer.id : uid(),
    x: num(layer.x, -200, 300, 50), y: num(layer.y, -200, 300, 50), size: num(layer.size, .1, 600, 32),
    rotation: num(layer.rotation, -360, 360, 0), opacity: num(layer.opacity, 0, 100, 100), hidden: layer.hidden === true,
    stretchX: num(layer.stretchX, .02, 50, 1), stretchY: num(layer.stretchY, .02, 50, 1),
    locked: layer.locked === true, lockRatio: layer.lockRatio !== false,
    stroke: color(layer.stroke, '#191d26'), strokeWidth: num(layer.strokeWidth, 0, 25, 0),
  };
  if (safeId(layer.group)) clean.group = layer.group;
  if (generatorFields[type] && (layer.generator || type === 'polygon')) clean.generator = {...readFields(layer.generator,generatorFields[type]),
    sunrise: layer.generator?.sunrise === true, alternate: layer.generator?.alternate === true,
    rayShape: ['Triangle','Rectangle','Round'].includes(layer.generator?.rayShape) ? layer.generator.rayShape : 'Triangle',
  };
  let count = fieldTypes.has(type) ? Object.values(fields).find(([key]) => key === type)[2] : type === 'crescent' || type === 'sun' ? 2 : 1;
  if (type === 'vector') {
    clean.vector = cleanVector(layer.vector);
    count = vectorColors(clean.vector).length;
    clean.aspect = num(clean.vector.box[2] / clean.vector.box[3], .005, 200, 1);
    if (['cover','stretch'].includes(layer.fit)) clean.fit = layer.fit;
  }
  if (type === 'image') {
    if (typeof layer.href !== 'string' || layer.href.length > 12_000_000 || !validImage.test(layer.href)) throw new Error('This project contains an unsupported image.');
    clean.href = layer.href;
    clean.aspect = num(layer.aspect, .005, 200, 1);
    if (['cover','stretch'].includes(layer.fit)) clean.fit = layer.fit;
  }
  if (type === 'text') {
    clean.text = typeof layer.text === 'string' ? layer.text.slice(0, 160) : 'Your text';
    clean.textStyle = ['straight','arched','ring'].includes(layer.textStyle) ? layer.textStyle : 'straight';
    clean.font = fonts.includes(layer.font) ? layer.font : fonts[0];
    const legacySize = Math.min(40, 150 / Math.max(4, clean.text.length));
    clean.fontSize = num(layer.fontSize, 1, 100, clean.textStyle === 'ring' ? Math.min(18, legacySize * 2.3) : legacySize);
    clean.letterSpacing = num(layer.letterSpacing, -4, 18, 0);
    clean.align = ['start','middle','end'].includes(layer.align) ? layer.align : 'middle';
    clean.textCurve = num(layer.textCurve, -100, 100, 73);
    clean.textRadius = num(layer.textRadius, 6, 110, 43);
    clean.textOffset = num(layer.textOffset, 0, 100, 50);
    clean.reverse = layer.reverse === true;
    clean.bold = layer.bold !== false;
  }
  if (type === 'pattern') {
    const mode = patterns.includes(layer.pattern?.mode) ? layer.pattern.mode : 'Horizontal';
    const featureCount=Math.round(num(layer.pattern?.count,stripeModes.includes(mode)?1:2,32,mode==='Solid'?2:3));
    count=patternColorCount(mode,featureCount);
    clean.pattern = {mode,count:featureCount,angle:num(layer.pattern?.angle,-180,180,45),width:num(layer.pattern?.width,1,95,20),
      offset:num(layer.pattern?.offset,1,99,50),inset:num(layer.pattern?.inset,0,45,0),
      reverse:layer.pattern?.reverse===true,vertical:layer.pattern?.vertical===true,base:layer.pattern?.base===true};
    clean.pattern.weights = Array.from({length:count}, (_,i) => num(layer.pattern?.weights?.[i], 1, 100, 10));
  }
  if (type === 'repeat') {
    clean.source = cleanLayer(layer.source,true);
    clean.layout = repeatSettings(layer.layout);
    count = clean.source.colors.length;
  }
  if (type === 'stroke') {
    if (!Array.isArray(layer.points) || layer.points.length < 2 || layer.points.length > 2500 ||
        layer.points.some((p) => !Array.isArray(p) || p.length !== 2)) throw new Error('This project contains an invalid brush stroke.');
    clean.points = layer.points.map(([x,y]) => [num(x,-10000,10000,0),num(y,-10000,10000,0)]);
    clean.brush = num(layer.brush, .1, 100, 2);
  }
  const vectorPalette = clean.vector ? vectorColors(clean.vector) : [];
  clean.colors = Array.from({length:count},(_,i) => color(layer.colors?.[i], clean.source?.colors[i] || vectorPalette[i] || color(layer.colors?.[i % (layer.colors?.length || 1)], colors[i % colors.length])));
  if (['linear','radial'].includes(layer.gradient?.type)) {
    const stops = Array.isArray(layer.gradient.stops) ? layer.gradient.stops.slice(0,8) : [];
    clean.gradient = {type:layer.gradient.type,angle:num(layer.gradient.angle,0,360,0),stops:
      stops.map((stop) => ({color:color(stop?.color),offset:num(stop?.offset,0,100,0)})).sort((a,b) => a.offset-b.offset)};
    if (clean.gradient.stops.length < 2) delete clean.gradient;
  }
  return clean;
}
export const isField = (layer) => fieldTypes.has(layer.type) || layer.type === 'pattern';
export const canRepeat = (layer) => !isField(layer) && !['repeat','stroke'].includes(layer.type) && !layer.fit;
export const normalizeLayer = (layer) => cleanLayer(layer);
export function dimensions(doc) {
  const [rw, rh] = doc.ratio === 'custom' ? [doc.customWidth, doc.customHeight] : doc.ratio.split(':').map(Number);
  const max = doc.ratio === 'custom' ? 1200 : 900;
  return rw >= rh ? [max, Math.max(1, Math.round(max * rh / rw))] : [Math.max(1, Math.round(max * rw / rh)), max];
}
const polygon = (points, fill) => `<polygon points="${points}" fill="${fill}"/>`;
const rect = (x, y, width, height, fill) => `<rect x="${x}" y="${y}" width="${width}" height="${height}" fill="${fill}"/>`;
const circle = (radius, fill) => `<circle r="${radius}" fill="${fill}"/>`;
const path = (data, fill) => `<path d="${data}" fill="${fill}"/>`;
function fieldSVG(layer, w, h, outline) {
  if (layer.type === 'pattern') return patternSVG(layer,w,h,outline);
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
function objectSVG(layer, prefix, fill = layer.colors[0]) {
  const type = layer.type;
  if (type === 'circle') return circle(50, fill);
  if (type === 'rectangle') return rect(-50, -35, 100, 70, fill);
  if (type === 'triangle') return polygon('0,-50 49,38 -49,38', fill);
  if (type === 'diamond') return polygon('0,-50 43,0 0,50 -43,0', fill);
  if (type === 'hexagon') return polygon('0,-50 43,-25 43,25 0,50 -43,25 -43,-25', fill);
  if (['star','star8','sun','crescent','cross','polygon'].includes(type) && (layer.generator || type === 'polygon')) return dynamicSVG(layer,prefix,fill);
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
  if (type === 'vector') {
    const [width,height] = baseSize(layer);
    return vectorMarkup(layer.vector,layer.colors,width,height);
  }
  if (type === 'stroke') return `<polyline points="${layer.points.map((p) => p.join(',')).join(' ')}" fill="none" stroke="${fill}" stroke-width="${layer.brush}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const content = escapes(layer.text || '');
  const size = layer.fontSize ?? Math.min(40, 150 / Math.max(4, (layer.text || '').length));
  const styling = `fill="${fill}" font-size="${size}" font-family="${escapes(layer.font || 'Georgia')}, serif" font-weight="${layer.bold === false ? 'normal' : 'bold'}" text-anchor="${layer.align || 'middle'}" letter-spacing="${layer.letterSpacing || 0}"`;
  if (layer.textStyle === 'arched' || layer.textStyle === 'ring') {
    const track = prefix + '-' + layer.id;
    const r = layer.textRadius ?? 43;
    const sweep = layer.reverse ? 0 : 1;
    const from = layer.reverse ? 49 : -49;
    const curve = layer.textStyle === 'ring' ? `M0 ${r}A${r} ${r} 0 1 ${sweep} 0 ${-r}A${r} ${r} 0 1 ${sweep} 0 ${r}` : `M${from} 22Q0 ${-(layer.textCurve ?? 73)} ${-from} 22`;
    return `<path id="${track}" d="${curve}" fill="none" stroke="none"/><text ${styling}><textPath href="#${track}" startOffset="${layer.textOffset ?? 50}%">${content}</textPath></text>`;
  }
  return `<text x="0" y="0" ${styling} dominant-baseline="central">${content}</text>`;
}

function dynamicSVG(layer,prefix,fill) {
  const settings = layer.generator || readFields({},generatorFields[layer.type]);
  const second = layer.colors[1] ?? fill;
  if (layer.type === 'star' || layer.type === 'star8') return polygon(radial(settings.points,50,settings.inset/2),fill);
  if (layer.type === 'polygon') return polygon(Array.from({length:settings.sides}, (_,i) => {
    const a = i*2*Math.PI/settings.sides-Math.PI/2;
    return `${50*Math.cos(a)},${50*Math.sin(a)}`;
  }).join(' '),fill);
  if (layer.type === 'cross') {
    const r = settings.thickness/2;
    return path(`M${-r} -50H${r}V${-r}H50V${r}H${r}V50H${-r}V${r}H-50V${-r}H${-r}Z`,fill);
  }
  if (layer.type === 'crescent') {
    const id = prefix+'-crescent';
    const mask = `<mask id="${id}" x="-55" y="-55" width="110" height="110" maskUnits="userSpaceOnUse"><circle r="50" fill="#fff"/><circle cx="${settings.offset/2}" r="${settings.cutout/2}" fill="#000"/></mask>`;
    return mask+`<circle r="50" fill="${fill}" mask="url(#${id})"/>`+(settings.starSize ? `<g transform="translate(${settings.starX/2} ${settings.starY/2})">${polygon(radial(5,settings.starSize/2,settings.starSize*.23),second)}</g>` : '');
  }
  const disc = settings.disc/2;
  const inset = Math.min(49,disc+settings.gap/2);
  const ray = settings.rayWidth/2 * Math.PI/settings.rays;
  const rays = Array.from({length:settings.rays},(_,i) => {
    const a = 360*i/settings.rays;
    if (settings.sunrise && a > 90 && a < 270) return '';
    const tip = settings.alternate && i%2 ? 43 : 50;
    const breadth = Math.sin(ray)*50;
    const shape = settings.rayShape === 'Round' ? ovalRay(inset,tip,breadth,second) : settings.rayShape === 'Rectangle' ?
      rect(-breadth/2,-tip,breadth,tip-inset,second) : polygon(`${-breadth},${-inset} 0,${-tip} ${breadth},${-inset}`,second);
    return `<g transform="rotate(${a})">${shape}</g>`;
  }).join('');
  return circle(disc,fill)+rays;
}

function ovalRay(inset,tip,breadth,fill) {
  return `<ellipse cy="${-(tip+inset)/2}" rx="${breadth/2}" ry="${(tip-inset)/2}" fill="${fill}"/>`;
}

function patternSVG(layer,w,h,outline) {
  const {mode,angle,width,offset,inset,weights,base} = layer.pattern;
  const [a,b,c,d] = layer.colors;
  if (advancedPatterns.includes(mode)) return advancedPattern(layer,w,h,outline);
  const underlay=base?rect(0,0,w,h,b):'';
  if (mode === 'Border') {
    const short = Math.min(w,h);
    const stroke = short*width/100;
    const sx = Math.max(.01,1-2*short*inset/(100*w));
    const sy = Math.max(.01,1-2*short*inset/(100*h));
    return underlay+`<path d="${outline}" transform="translate(${w/2} ${h/2}) scale(${sx} ${sy}) translate(${-w/2} ${-h/2})" fill="none" stroke="${a}" stroke-width="${stroke*2}"/>`;
  }
  if (mode === 'Canton') return underlay+rect(0,0,w*offset/100,h*width/100,a);
  if (mode === 'Chevron') return underlay+polygon(`0,0 ${w*offset/100},${h/2} 0,${h}`,a);
  if (mode === 'Diamond') return underlay+polygon(`${w/2},0 ${w},${h/2} ${w/2},${h} 0,${h/2}`,a);
  if (mode === 'Quarters') return [[0,0,a],[w/2,0,b],[0,h/2,c],[w/2,h/2,d]].map(([x,y,fill])=>rect(x,y,w/2,h/2,fill)).join('');
  if (['Cross','Nordic cross','Saltire'].includes(mode)) {
    const thick = Math.min(w,h)*width/100;
    const center = w*(mode === 'Nordic cross' && offset === 50 ? .34 : offset/100);
    const base = rect(0,0,w,h,b);
    if (mode === 'Saltire') return base+`<path d="M0 0L${w} ${h} M0 ${h}L${w} 0" stroke="${a}" stroke-width="${thick}" fill="none"/>`;
    return base+rect(0,(h-thick)/2,w,thick,a)+rect(center-thick/2,0,thick,h,a);
  }
  const vertical = mode === 'Vertical';
  const diagonal = mode === 'Diagonal';
  const side = Math.hypot(w,h);
  const total = weights.reduce((sum,val) => sum+val,0);
  const extent = diagonal ? side : vertical ? w : h;
  let pos = diagonal ? (h-side)/2 : 0;
  const strips = layer.colors.map((fill,i) => {
    const size = extent*weights[i]/total;
    const segment = vertical ? rect(pos,0,size+.15,h,fill) : rect(diagonal ? (w-side)/2 : 0,pos,diagonal ? side : w,size+.15,fill);
    pos += size;
    return segment;
  }).join('');
  return diagonal ? `<g transform="rotate(${angle} ${w/2} ${h/2})">${strips}</g>` : strips;
}

function gradientMarkup(gradient,id) {
  if (!gradient) return '';
  const stops = gradient.stops.map(({color:fill,offset})=>`<stop offset="${offset}%" stop-color="${fill}"/>`).join('');
  return gradient.type === 'radial' ? `<radialGradient id="${id}">${stops}</radialGradient>` :
    `<linearGradient id="${id}" gradientTransform="rotate(${gradient.angle} .5 .5)">${stops}</linearGradient>`;
}

export function baseSize(layer) {
  if (['image','vector'].includes(layer.type)) {
    const a = layer.aspect || 1;
    return a >= 1 ? [100,100/a] : [100*a,100];
  }
  if (layer.type === 'rectangle') return [100,70];
  if (layer.type === 'text' && layer.textStyle === 'straight') return [Math.min(900,Math.max(20,(layer.fontSize ?? 16)*(layer.text?.length ?? 1)*.57)),(layer.fontSize ?? 16)*1.25];
  if (layer.type === 'text' && layer.textStyle === 'ring') return [Math.max(30,layer.textRadius*2+layer.fontSize),Math.max(30,layer.textRadius*2+layer.fontSize)];
  return [100,100];
}

export function metrics(layer,w,h) {
  const short = Math.min(w,h);
  const x = w*(layer.x ?? 50)/100;
  const y = h*(layer.y ?? 50)/100;
  const scale = short*(layer.size ?? 100)/10000;
  const sx = scale*(layer.stretchX ?? 1);
  const sy = scale*(layer.stretchY ?? 1);
  let [width,height] = baseSize(layer);
  width *= sx;
  height *= sy;
  if (layer.type === 'repeat') {
    const points = repeatPositions(layer.layout,w,h);
    const size = short*layer.layout.size/100;
    width = 2*Math.max(...points.map(([x]) => Math.abs(x)))+size;
    height = 2*Math.max(...points.map(([,y]) => Math.abs(y)))+size;
  }
  if (layer.type === 'stroke') {
    width = Math.max(...layer.points.map(([x]) => Math.abs(x)))*2*sx+layer.brush*sx;
    height = Math.max(...layer.points.map(([,y]) => Math.abs(y)))*2*sy+layer.brush*sy;
  }
  if (isField(layer) || layer.fit) return {x:w/2,y:h/2,width:w,height:h,sx,sy};
  return {x,y,width,height,sx,sy};
}

export function copiesOf(layer,w,h) {
  const rad = layer.rotation*Math.PI/180;
  return repeatPositions(layer.layout,w,h).map(([x,y,rotation],i) => ({
    ...structuredClone(layer.source), id:uid(), name:layer.source.name+' '+(i+1),
    x:layer.x+(x*Math.cos(rad)-y*Math.sin(rad))*100/w,
    y:layer.y+(x*Math.sin(rad)+y*Math.cos(rad))*100/h,
    size:layer.layout.size, rotation: ((rotation+layer.rotation+180)%360+360)%360-180,
    colors:[...layer.colors], opacity:layer.opacity, gradient:layer.gradient, stroke:layer.stroke, strokeWidth:layer.strokeWidth,
  }));
}

function outlineMarkup(layer,m,handles) {
  if (layer.locked) handles = false;
  const {x,y,width,height} = m;
  const left = -width/2, top = -height/2;
  const dots = handles ? [[left,top,'nw'],[width/2,top,'ne'],[left,height/2,'sw'],[width/2,height/2,'se'],[0,top-26,'rotate']].map(([cx,cy,name])=>
    `<circle cx="${cx}" cy="${cy}" r="6" fill="#fff" stroke="#147bbb" stroke-width="2" vector-effect="non-scaling-stroke" data-handle="${name}" data-layer="${layer.id}"/>`).join('') : '';
  return `<g transform="translate(${x} ${y}) rotate(${handles || !isField(layer) && !layer.fit ? layer.rotation : 0})"><rect x="${left}" y="${top}" width="${width}" height="${height}" fill="none" stroke="#13bdfa" stroke-width="1.5" stroke-dasharray="5 3" vector-effect="non-scaling-stroke" pointer-events="none"/>${handles ? `<path d="M0 ${top}v-24" stroke="#13bdfa" vector-effect="non-scaling-stroke" pointer-events="none"/>` : ''}${dots}</g>`;
}

export function svg(doc, {prefix = 'flag', selected = [], guides = false, grid = null, lines = null, interactive = false} = {}) {
  const [w,h] = dimensions(doc);
  const outline = silhouettePath(doc.silhouette,w,h,doc.shapeOptions || shapeDefaults);
  const background = doc.transparent ? '' : rect(0,0,w,h,doc.background);
  const selection = [];
  const layers = doc.layers.filter((layer) => !layer.hidden).map((layer) => {
    const key = prefix+'-'+layer.id;
    const target = interactive ? ` data-layer="${layer.id}"` : '';
    const opacity = layer.opacity/100;
    const m = metrics(layer,w,h);
    if (interactive && selected.includes(layer.id)) selection.push(outlineMarkup(layer,m,selected.length === 1 && !isField(layer) && !layer.fit));
    const gradient = layer.gradient ? gradientMarkup(layer.gradient,key+'-fill') : '';
    const fill = gradient ? `url(#${key}-fill)` : layer.colors[0];
    const stroke = layer.strokeWidth ? ` stroke="${layer.stroke}" stroke-width="${layer.strokeWidth}" stroke-linejoin="round"` : '';
    if (isField(layer)) {
      const painted = gradient ? {...layer,colors:[fill,...layer.colors.slice(1)]} : layer;
      return gradient+`<g${target} opacity="${opacity}">${fieldSVG(painted,w,h,outline)}</g>`;
    }
    if (layer.fit) {
      const a = layer.aspect;
      const width = layer.fit === 'stretch' ? w : Math.min(w,h*a);
      const height = layer.fit === 'stretch' ? h : width/a;
      const content = layer.type === 'image' ? `<image x="${-width/2}" y="${-height/2}" width="${width}" height="${height}" preserveAspectRatio="none" href="${layer.href}"/>` : vectorMarkup(layer.vector,layer.colors,width,height);
      return `<g${target} transform="translate(${w/2} ${h/2})" opacity="${opacity}">${content}</g>`;
    }
    if (layer.type === 'repeat') {
      const id = key+'-element';
      const scale = Math.min(w,h)*layer.layout.size/10000;
      const points = repeatPositions(layer.layout,w,h);
      const content = objectSVG({...layer.source,colors:layer.colors},key,fill);
      const instances = points.map(([x,y,a]) => `<use href="#${id}" transform="translate(${x} ${y}) rotate(${a}) scale(${scale})"/>`).join('');
      const hit = interactive ? rect(-m.width/2,-m.height/2,m.width,m.height,'transparent') : '';
      return gradient+`<defs><g id="${id}"${stroke}>${content}</g></defs><g${target} transform="translate(${m.x} ${m.y}) rotate(${layer.rotation})" opacity="${opacity}">${hit}${instances}</g>`;
    }
    const transform = `translate(${m.x} ${m.y}) rotate(${layer.rotation}) scale(${m.sx} ${m.sy})`;
    const [bw,bh] = baseSize(layer);
    const targetArea = interactive && layer.type !== 'stroke' ? rect(-bw/2,-bh/2,bw,bh,'transparent') : '';
    return gradient+`<g${target} transform="${transform}" opacity="${opacity}">${targetArea}<g${stroke}>${objectSVG(layer,key,fill)}</g></g>`;
  }).join('');
  const overlays = interactive ? guidesMarkup(grid || (guides ? {...gridDefaults,visible:true,columns:2,rows:2} : null),w,h,lines) : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${escapes(doc.title)}"><defs><clipPath id="${prefix}-outline"><path d="${outline}"/></clipPath></defs><g clip-path="url(#${prefix}-outline)">${background}${layers}<g pointer-events="none">${overlays}</g></g>${selection.join('')}</svg>`;
}
