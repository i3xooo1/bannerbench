const geometry = {
  path: {d: /^[AaCcHhLlMmQqSsTtVvZz0-9eE.,+\s-]+$/},
  rect: {x: true, y: true, width: true, height: true, rx: true, ry: true},
  circle: {cx: true, cy: true, r: true},
  ellipse: {cx: true, cy: true, rx: true, ry: true},
  line: {x1: true, x2: true, y1: true, y2: true},
  polygon: {points: true},
  polyline: {points: true},
};
const numeric = /^[0-9eE.,+\s-]+$/;
const transformPattern = /^(?:(?:matrix|translate|scale|rotate|skewX|skewY)\([0-9eE.,+\s-]+\)\s*,?\s*)+$/;
export const safeId = (value) => typeof value === 'string' && /^[a-zA-Z0-9_-]{1,64}$/.test(value);
const permittedStyles = new Set(['fill','stroke','stroke-width','stroke-miterlimit','fill-rule','stroke-linecap','stroke-linejoin','opacity','fill-opacity','stroke-opacity']);
const namedColors = {black:'#000000',white:'#ffffff',red:'#ff0000',blue:'#0000ff',green:'#008000',yellow:'#ffff00',gold:'#ffd700',gray:'#808080',grey:'#808080',maroon:'#800000',navy:'#000080',purple:'#800080',orange:'#ffa500',silver:'#c0c0c0',cyan:'#00ffff',lime:'#00ff00',transparent:'none'};

export function parsePaint(value) {
  if (typeof value !== 'string') return null;
  const input = value.toLowerCase().trim();
  if (input === 'none') return 'none';
  if (Object.hasOwn(namedColors,input)) return namedColors[input];
  if (/^#[a-f0-9]{6}$/.test(input)) return input;
  if (/^#[a-f0-9]{3}$/.test(input)) return '#' + [...input.slice(1)].map((ch) => ch+ch).join('');
  const rgb = input.match(/^(?:rgb\(\s*)?(\d{1,3})(?:\s*,\s*|\s+)(\d{1,3})(?:\s*,\s*|\s+)(\d{1,3})\s*\)?$/)?.slice(1);
  return rgb?.every((part) => Number(part) <= 255) ? '#' + rgb.map((part) => Number(part).toString(16).padStart(2,'0')).join('') : null;
}

function numericText(value, max = 500000) {
  return typeof value === 'string' && value.length > 0 && value.length <= max && numeric.test(value);
}

export function cleanVector(raw) {
  if (!raw || !Array.isArray(raw.box) || raw.box.length !== 4 || raw.box.some((n) => typeof n !== 'number' || !Number.isFinite(n) || Math.abs(n) > 1e7) || raw.box[2] <= 0 || raw.box[3] <= 0 ||
      !Array.isArray(raw.parts) || !raw.parts.length || raw.parts.length > 5000) throw new Error('This vector contains unsupported geometry.');
  const parts = raw.parts.map((part) => {
    if (!part || !Object.hasOwn(geometry, part.tag)) throw new Error('Unsupported shape in vector.');
    const a = {};
    for (const [name, rule] of Object.entries(geometry[part.tag])) {
      const value = part.a?.[name];
      if ((rule === true && numericText(value)) || (rule !== true && typeof value === 'string' && value.length <= 500000 && rule.test(value))) a[name] = value;
    }
    for (const key of ['stroke-width','stroke-miterlimit','opacity','fill-opacity','stroke-opacity']) if (numericText(part.a?.[key],24)) a[key] = part.a[key];
    if (['nonzero','evenodd'].includes(part.a?.['fill-rule'])) a['fill-rule'] = part.a['fill-rule'];
    if (['butt','round','square'].includes(part.a?.['stroke-linecap'])) a['stroke-linecap'] = part.a['stroke-linecap'];
    if (['miter','round','bevel'].includes(part.a?.['stroke-linejoin'])) a['stroke-linejoin'] = part.a['stroke-linejoin'];
    if (typeof part.a?.transform === 'string' && part.a.transform.length < 4000 && transformPattern.test(part.a.transform)) a.transform = part.a.transform;
    const paints = Object.fromEntries(['fill','stroke'].map((key) => [key, parsePaint(part[key]) || (key === 'fill' ? '#000000' : 'none')]));
    return {tag:part.tag,a,...paints};
  });
  return {box:raw.box,parts};
}

export function readSvg(text) {
  const doc = new DOMParser().parseFromString(text,'image/svg+xml');
  const root = doc.documentElement;
  if (root.localName !== 'svg' || doc.doctype || root.namespaceURI !== 'http://www.w3.org/2000/svg') throw new Error('Choose a valid SVG file.');
  const box = (root.getAttribute('viewBox') || '').trim().split(/[\s,]+/).map(Number);
  const intrinsic = (key) => parseFloat(root.getAttribute(key) || '');
  const view = box.length === 4 ? box : [0,0,intrinsic('width'),intrinsic('height')];
  const parts = [];
  const unsupported = new Set();
  const references = new Map([...root.querySelectorAll('[id]')].map((node) => [node.id,node]));
  function walk(node, base, transforms, opacity, stack = []) {
    if (['title','desc','metadata','defs'].includes(node.localName)) return;
    if (parts.length >= 5000) throw new Error('This SVG expands to more than 5,000 parts.');
    if (node.namespaceURI !== root.namespaceURI || !['g','svg','use'].includes(node.localName) && !Object.hasOwn(geometry,node.localName)) {
      unsupported.add(node.localName);
      return;
    }
    if (node.localName === 'svg' && node !== root) { unsupported.add('nested SVG'); return; }
    const style = {...base};
    const transform = node.getAttribute('transform');
    if (transform && !transformPattern.test(transform)) unsupported.add('transform');
    const next = transform ? [...transforms,transform] : transforms;
    let localOpacity = node.getAttribute('opacity');
    for (const key of permittedStyles) {
      const value = node.getAttribute(key);
      if (value && key !== 'opacity') style[key] = value;
    }
    for (const token of (node.getAttribute('style') || '').split(';')) {
      const [name,value] = token.split(':').map((x) => x.trim());
      if (name === 'opacity') localOpacity = value;
      else if (permittedStyles.has(name) && value) style[name] = value;
      else if (name && name !== 'display') unsupported.add(name);
    }
    for (const name of ['clip-path','mask','filter','class','vector-effect']) if (node.hasAttribute(name)) unsupported.add(name);
    if (localOpacity !== null && localOpacity !== undefined && Number.isFinite(Number(localOpacity))) opacity *= Math.max(0,Math.min(1,Number(localOpacity)));
    if (node.getAttribute('display') === 'none' || /display\s*:\s*none/.test(node.getAttribute('style') || '')) return;
    if (node.localName === 'use') {
      const href = node.getAttribute('href') || node.getAttributeNS('http://www.w3.org/1999/xlink','href') || '';
      const aim = href.startsWith('#') && references.get(href.slice(1));
      const x = node.getAttribute('x') || '0';
      const y = node.getAttribute('y') || '0';
      if (!aim || stack.includes(aim) || stack.length >= 12 || !numericText(x,24) || !numericText(y,24)) {
        unsupported.add('SVG reference');
        return;
      }
      const placement = x==='0' && y==='0' ? next : [...next,'translate('+x+' '+y+')'];
      walk(aim,style,placement,opacity,[...stack,aim]);
      return;
    }
    if (node.localName === 'g' || node === root) { for (const child of node.children) walk(child,style,next,opacity,stack); return; }
    const a = {};
    for (const key of Object.keys(geometry[node.localName])) {
      const value = node.getAttribute(key);
      if (value !== null) {
        if ((geometry[node.localName][key] === true && !numericText(value)) || (geometry[node.localName][key] !== true && !geometry[node.localName][key].test(value))) unsupported.add(key + ' geometry');
        a[key] = value;
      }
    }
    for (const key of permittedStyles) {
      if (key !== 'fill' && key !== 'stroke' && key !== 'opacity' && style[key]) a[key] = style[key];
    }
    if (opacity !== 1) a.opacity = String(opacity);
    if (next.length) a.transform = next.join(' ');
    if (!parsePaint(style.fill) || !parsePaint(style.stroke)) unsupported.add('paint');
    parts.push({tag:node.localName,a,fill:style.fill,stroke:style.stroke});
  }
  walk(root,{fill:'#000000',stroke:'none'},[],1);
  if (unsupported.size) throw new Error('Editable SVG import does not support ' + [...unsupported].slice(0,6).join(', ') + '.');
  return cleanVector({box:view,parts});
}

export function vectorColors(vector) {
  return [...new Set(vector.parts.flatMap(({fill,stroke}) => [fill,stroke]).filter((fill) => fill !== 'none'))].slice(0,64);
}

export function vectorMarkup(vector, paints, width, height) {
  const [x,y,w,h] = vector.box;
  const palette = new Map(vectorColors(vector).map((value,index) => [value,paints[index] || value]));
  const parts = vector.parts.map(({tag,a,fill,stroke}) => {
    const attrs = Object.entries(a).map(([key,value]) => ` ${key}="${value}"`).join('');
    return `<${tag}${attrs} fill="${palette.get(fill) || fill}" stroke="${palette.get(stroke) || stroke}"/>`;
  }).join('');
  return `<g transform="scale(${width/w} ${height/h}) translate(${-x-w/2} ${-y-h/2})">${parts}</g>`;
}
