import { blank, clone, color, dimensions, escapes, field, fields, isField, normalize, num, object, randomFlag, shapes, svg, symbols, templates, uid } from './flags.js';

const $ = (id) => document.getElementById(id);
const storageKey = 'bannerbench:v1';
const projectInput = $('project-input');
const imageInput = $('image-input');
const drawing = $('flag');
const history = [];
const future = [];
let doc = clone(templates[0]);
let selected = null;
let guides = false;
let drag = null;
let messageTimer;
try {
  const saved = localStorage.getItem(storageKey);
  if (saved) doc = normalize(JSON.parse(saved));
} catch {
  $('save-state').textContent = 'Previous project could not be loaded';
}

const strokes = {
  download: 'M12 3v12m-4-4 4 4 4-4M5 15v5h14v-5', undo: 'M9 14 4 9l5-5M4 9h9a6 6 0 0 1 6 6v3',
  redo: 'm15 14 5-5-5-5m5 5h-9a6 6 0 0 0-6 6v3', dice: 'M4 4h16v16H4zM8 8h.01M12 12h.01M16 16h.01',
  plus: 'M12 5v14M5 12h14', layout: 'M4 5h16v14H4zM4 10h16M4 14h16',
  shape: 'M9 3 3 13h12L9 3zm6 10h6v8h-8v-6', star: 'm12 3 2.8 5.8 6.4.9-4.6 4.5 1.1 6.4-5.7-3-5.7 3 1.1-6.4-4.6-4.5 6.4-.9z',
  text: 'M4 6V4h16v2M12 4v16m-4 0h8', image: 'M4 4h16v16H4zm0 13 5-5 4 4 3-3 4 4M15 9h.01',
  grid: 'M4 4h16v16H4zM4 12h16M12 4v16', up: 'm6 14 6-6 6 6', down: 'm6 10 6 6 6-6', right: 'M4 12h15m-6-6 6 6-6 6',
  folder: 'M3 6h7l2 3h9v11H3z', external: 'M14 4h6v6m0-6-8 8m6 1v7H4V6h7', close: 'm6 6 12 12m0-12L6 18', eye: 'M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6zm10-2a2 2 0 1 0 0 4 2 2 0 0 0 0-4z',
  hide: 'm4 4 16 16M3 12s3-6 9-6 9 6 9 6a15 15 0 0 1-2 2.5M6 16a11 11 0 0 0 6 2 10 10 0 0 0 3-.45',
};
const icon = (name) => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="${strokes[name]}"/></svg>`;
document.querySelectorAll('[data-icon]').forEach((element) => {
  element.classList.add('icon-host');
  element.insertAdjacentHTML('beforeend', `<span class="icon">${icon(element.dataset.icon)}</span>`);
});

function save() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(doc));
    $('save-state').textContent = 'Saved in this browser';
  } catch {
    $('save-state').textContent = 'Browser storage is full or unavailable. Save a project file to keep your changes.';
  }
}
function notify(text) {
  clearTimeout(messageTimer);
  $('notice').textContent = text;
  $('notice').hidden = false;
  messageTimer = setTimeout(() => { $('notice').hidden = true; }, 4400);
}
function remember(previous) {
  history.push(previous);
  if (history.length > 40) history.shift();
  future.length = 0;
}
function edit(update, nextSelection = selected) {
  const previous = clone(doc);
  update();
  selected = nextSelection;
  if (JSON.stringify(previous) !== JSON.stringify(doc)) {
    remember(previous);
    save();
  }
  render();
}
function travel(from, to) {
  if (!from.length) return;
  to.push(doc);
  doc = from.pop();
  save();
  render();
}
function replace(next) {
  edit(() => { doc = clone(next); }, null);
}
const selectedLayer = () => doc.layers.find(({id}) => id === selected);
function updateDrawing() {
  drawing.innerHTML = svg(doc, {selected, guides, interactive: true, prefix: 'preview'});
  fitDrawing();
}
function fitDrawing() {
  const [w, h] = dimensions(doc);
  const area = drawing.parentElement;
  const style = getComputedStyle(area);
  const available = area.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
  const idealHeight = window.matchMedia('(max-width: 720px)').matches ? 275 : 418;
  drawing.style.width = `${Math.max(0, Math.min(available * .94, 730, idealHeight * w / h))}px`;
  drawing.style.aspectRatio = `${w} / ${h}`;
}
new ResizeObserver(fitDrawing).observe(drawing.parentElement);
function render() {
  if (!selectedLayer()) selected = null;
  const [w, h] = dimensions(doc);
  $('title').value = doc.title;
  $('ratio').value = doc.ratio;
  $('ratio-width').value = doc.customWidth;
  $('ratio-height').value = doc.customHeight;
  $('custom-ratio').hidden = doc.ratio !== 'custom';
  $('silhouette').value = doc.silhouette;
  $('background').value = doc.background;
  $('transparent').checked = doc.transparent;
  $('size').textContent = `${w} × ${h} px`;
  $('ratio-readout').textContent = doc.ratio === 'custom' ? `${doc.customWidth}:${doc.customHeight}` : doc.ratio;
  $('undo').disabled = !history.length;
  $('redo').disabled = !future.length;
  $('raise').disabled = !selected || doc.layers.at(-1)?.id === selected;
  $('lower').disabled = !selected || doc.layers[0]?.id === selected;
  updateDrawing();
  renderLayers();
  renderProperties();
  updateExport();
}
function renderLayers() {
  const list = $('layers');
  list.replaceChildren();
  if (!doc.layers.length) {
    const empty = document.createElement('li');
    empty.className = 'empty';
    empty.textContent = 'Add a field, shape, or symbol to begin.';
    list.append(empty);
    return;
  }
  [...doc.layers].reverse().forEach((layer) => {
    const item = document.createElement('li');
    item.className = 'layer';
    item.classList.toggle('active', layer.id === selected);
    const label = document.createElement('button');
    label.className = 'layer-label';
    label.dataset.select = layer.id;
    label.setAttribute('aria-pressed', String(layer.id === selected));
    const swatch = document.createElement('span');
    swatch.className = 'swatch';
    swatch.style.setProperty('--swatch', layer.colors[0]);
    const name = document.createElement('span');
    name.textContent = layer.name;
    label.append(swatch, name);
    const visibility = document.createElement('button');
    visibility.className = 'icon-button';
    visibility.dataset.visibility = layer.id;
    visibility.setAttribute('aria-label', `${layer.hidden ? 'Show' : 'Hide'} ${layer.name}`);
    visibility.innerHTML = `<span class="icon">${icon(layer.hidden ? 'hide' : 'eye')}</span>`;
    item.append(label, visibility);
    list.append(item);
  });
}
const property = (key, label, value, bounds) => `<label>${label}<input data-property="${key}" value="${escapes(value)}" ${bounds ? `type="number" min="${bounds[0]}" max="${bounds[1]}" step="${bounds[2] || 1}"` : 'maxlength="40"'}></label>`;
function renderProperties() {
  const layer = selectedLayer();
  const panel = $('properties');
  panel.hidden = !layer;
  if (!layer) return;
  const swatches = layer.type === 'image' ? '' : layer.colors.map((fill, i) => `<label class="swatch-row">${layer.colors.length > 1 ? 'Color ' + (i + 1) : 'Color'} <input type="color" data-color="${i}" value="${fill}"></label>`).join('');
  const position = isField(layer) ? '' : `<div class="pair">${property('x','X (%)',layer.x,[0,100,.1])}${property('y','Y (%)',layer.y,[0,100,.1])}</div>
  <div class="pair">${property('size','Size (%)',layer.size,[1,160])}${property('rotation','Rotation (°)',layer.rotation,[-360,360])}</div>`;
  const textFields = layer.type === 'text' ? `<label>Text<input data-property="text" maxlength="70" value="${escapes(layer.text)}"></label>
  <label>Text path<select data-property="textStyle"><option value="straight">Straight</option><option value="arched">Arched</option><option value="ring">Ring</option></select></label>` : '';
  panel.innerHTML = `<h2>Edit layer</h2>${property('name','Layer name',layer.name)}${textFields}${swatches}${position}
  <div class="pair">${property('opacity','Opacity (%)',layer.opacity,[0,100])}</div>
  <div class="pair"><button class="button" data-action="duplicate">Duplicate</button><button class="button" data-action="delete">Delete</button></div>`;
  if (layer.type === 'text') panel.querySelector('[data-property="textStyle"]').value = layer.textStyle;
}
function restoreControl(container, attribute, value) {
  const current = [...container.querySelectorAll(`[${attribute}]`)].find((element) => element.getAttribute(attribute) === value);
  current?.focus({preventScroll: true});
}
$('layers').addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (!button) return;
  if (button.dataset.select) {
    selected = button.dataset.select;
    render();
    restoreControl($('layers'), 'data-select', selected);
  } else {
    const layer = doc.layers.find(({id}) => id === button.dataset.visibility);
    edit(() => { layer.hidden = !layer.hidden; });
    restoreControl($('layers'), 'data-visibility', layer.id);
  }
});
$('properties').addEventListener('change', ({target}) => {
  const layer = selectedLayer();
  if (!layer) return;
  const shouldRestoreFocus = document.activeElement === target;
  if (target.dataset.color !== undefined) {
    edit(() => { layer.colors[Number(target.dataset.color)] = color(target.value); });
    if (shouldRestoreFocus) restoreControl($('properties'), 'data-color', target.dataset.color);
    return;
  }
  const key = target.dataset.property;
  if (!key) return;
  edit(() => {
    const value = target.value;
    if (key === 'name') layer.name = value.trim() || layer.name;
    else if (key === 'text' || key === 'textStyle') layer[key] = value;
    else layer[key] = num(value, Number(target.min), Number(target.max), layer[key]);
  });
  if (shouldRestoreFocus) restoreControl($('properties'), 'data-property', key);
});
$('properties').addEventListener('click', (event) => {
  const action = event.target.closest('button')?.dataset.action;
  const layer = selectedLayer();
  if (!layer) return;
  if (action === 'duplicate') add({...clone(layer), id: uid(), name: (layer.name + ' copy').slice(0, 40)});
  if (action === 'delete') {
    const index = doc.layers.indexOf(layer);
    const next = doc.layers[index + 1] || doc.layers[index - 1];
    edit(() => { doc.layers.splice(index, 1); }, next?.id ?? null);
    if (next) restoreControl($('layers'), 'data-select', next.id);
    else $('all-templates').focus();
  }
});
function moveLayer(offset) {
  const index = doc.layers.findIndex(({id}) => id === selected);
  const next = index + offset;
  if (index < 0 || next < 0 || next >= doc.layers.length) return;
  edit(() => { [doc.layers[index], doc.layers[next]] = [doc.layers[next], doc.layers[index]]; });
}
$('raise').addEventListener('click', () => moveLayer(1));
$('lower').addEventListener('click', () => moveLayer(-1));

$('title').addEventListener('change', ({target}) => edit(() => { doc.title = target.value.trim() || 'Untitled flag'; }));
for (const [id, key] of [['ratio','ratio'],['silhouette','silhouette'],['background','background'],['transparent','transparent'],['ratio-width','customWidth'],['ratio-height','customHeight']]) {
  $(id).addEventListener('change', ({target}) => edit(() => {
    doc[key] = target.type === 'checkbox' ? target.checked : target.type === 'number' ? num(target.value, 1, 100, doc[key]) : target.value;
  }));
}
$('toggle-guides').addEventListener('click', () => {
  guides = !guides;
  $('toggle-guides').setAttribute('aria-pressed', String(guides));
  updateDrawing();
});
$('undo').addEventListener('click', () => travel(history, future));
$('redo').addEventListener('click', () => travel(future, history));
$('new').addEventListener('click', () => replace(blank()));
$('surprise').addEventListener('click', () => replace(randomFlag()));
document.addEventListener('keydown', (event) => {
  if (!(event.ctrlKey || event.metaKey) || event.target.closest('input, select, textarea, dialog')) return;
  const key = event.key.toLowerCase();
  if (key === 'z' || key === 'y') {
    event.preventDefault();
    if (event.shiftKey || key === 'y') travel(future, history);
    else travel(history, future);
  }
});

drawing.addEventListener('pointerdown', (event) => {
  if (!event.isPrimary || event.button !== 0) return;
  const id = event.target.closest('[data-layer]')?.dataset.layer;
  if (!id) {
    selected = null;
    render();
    return;
  }
  selected = id;
  const layer = selectedLayer();
  if (!isField(layer)) {
    drawing.setPointerCapture(event.pointerId);
    const bounds = drawing.getBoundingClientRect();
    drag = {id: event.pointerId, previous: clone(doc), clientX: event.clientX, clientY: event.clientY,
      width: bounds.width, height: bounds.height, x: layer.x, y: layer.y};
  }
  render();
});
drawing.addEventListener('pointermove', (event) => {
  if (drag?.id !== event.pointerId) return;
  const layer = selectedLayer();
  if (!layer) return;
  layer.x = Math.round(num(drag.x + (event.clientX - drag.clientX) * 100 / drag.width, 0, 100, 50) * 10) / 10;
  layer.y = Math.round(num(drag.y + (event.clientY - drag.clientY) * 100 / drag.height, 0, 100, 50) * 10) / 10;
  updateDrawing();
});
function finishDrag(event) {
  if (drag?.id !== event.pointerId) return;
  if (JSON.stringify(drag.previous) !== JSON.stringify(doc)) {
    remember(drag.previous);
    save();
  }
  drag = null;
  render();
}
drawing.addEventListener('pointerup', finishDrag);
drawing.addEventListener('pointercancel', finishDrag);
drawing.addEventListener('lostpointercapture', finishDrag);

function add(layer) {
  if (doc.layers.length >= 60) {
    notify('Delete a layer before adding another. A flag can hold 60 layers.');
    return;
  }
  edit(() => { doc.layers.push(layer); }, layer.id);
}
function sampleButton(name, preview, index, className, action) {
  const button = document.createElement('button');
  button.className = className;
  button.innerHTML = `<span class="sample" aria-hidden="true">${svg(preview, {prefix: className + '-' + index})}</span><span>${escapes(name)}</span>`;
  button.addEventListener('click', action);
  return button;
}
const library = $('library');
library.setAttribute('aria-labelledby','library-title');
function openLibrary(category) {
  const grid = $('library-grid');
  grid.replaceChildren();
  const heading = {templates:'Flag templates',layout:'Add a field',shape:'Add a shape',symbol:'Add a symbol'};
  $('library-title').textContent = heading[category];
  if (category === 'templates') {
    templates.forEach((template, i) => grid.append(sampleButton(template.title, template, i, 'library-item', () => {
      replace(template);
      library.close();
    })));
  } else {
    const list = category === 'layout' ? fields : category === 'shape' ? shapes : symbols;
    Object.keys(list).forEach((name, i) => {
      const newLayer = () => category === 'layout' ? field(name) : object(name, list[name], '#fff0d9', 50, 50, 54);
      const preview = {...blank(), ratio: '2:1', background:'#263e9b', layers:[newLayer()]};
      grid.append(sampleButton(name, preview, i, 'library-item', () => {
        add(newLayer());
        library.close();
      }));
    });
  }
  library.showModal();
}
for (const button of document.querySelectorAll('[data-library]')) {
  button.addEventListener('click', () => openLibrary(button.dataset.library));
}
for (const button of document.querySelectorAll('[data-close]')) {
  button.addEventListener('click', () => $(button.dataset.close).close());
}
$('all-templates').addEventListener('click', () => openLibrary('templates'));
templates.slice(0, 6).forEach((template, i) => {
  $('template-strip').append(sampleButton(template.title, template, i, 'template', () => replace(template)));
});
$('add-text').addEventListener('click', () => {
  add({...object('Text','text'), text: 'Your text', textStyle: 'straight'});
  $('properties').querySelector('[data-property="text"]')?.select();
});
$('add-image').addEventListener('click', () => imageInput.click());
imageInput.addEventListener('change', async () => {
  const file = imageInput.files?.[0];
  imageInput.value = '';
  if (!file) return;
  if (!['image/png','image/jpeg','image/webp'].includes(file.type) || file.size > 1_400_000) {
    notify('Choose a PNG, JPG, or WebP image under 1.4 MB.');
    return;
  }
  const image = new FileReader();
  image.onerror = () => notify('The image could not be read.');
  image.onload = async () => {
    try {
      const decoded = new Image();
      decoded.src = image.result;
      await decoded.decode();
      add({...object(file.name.slice(0, 40), 'image'), href: image.result,
        aspect: num(decoded.naturalWidth / decoded.naturalHeight, .03, 30, 1)});
    } catch {
      notify('The image could not be opened.');
    }
  };
  image.readAsDataURL(file);
});

function downloadBlob(blob, name) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = name;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
const basename = () => doc.title.normalize('NFKD').replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase() || 'flag';
$('save-project').addEventListener('click', () => downloadBlob(
  new Blob([JSON.stringify({version: 1, document: doc}, null, 2)], {type: 'application/json'}), basename() + '.bannerbench.json'
));
$('open-project').addEventListener('click', () => projectInput.click());
projectInput.addEventListener('change', async () => {
  const file = projectInput.files?.[0];
  projectInput.value = '';
  if (!file) return;
  try {
    if (file.size > 120_000_000) throw new Error('This project exceeds the 120 MB file limit.');
    const raw = JSON.parse(await file.text());
    if (raw?.version !== 1) throw new Error('Choose a Bannerbench project file.');
    replace(normalize(raw.document));
    notify('Project opened.');
  } catch (error) {
    notify(error instanceof SyntaxError ? 'That file is not valid JSON.' : error.message || 'The project could not be opened.');
  }
});
function updateExport() {
  const [w, h] = dimensions(doc);
  const vector = $('format').value === 'SVG';
  $('scale').disabled = vector;
  const scale = vector ? 1 : Number($('scale').value);
  $('export-size').textContent = vector ? `Scalable vector · ${w} × ${h} view box` : `${w * scale} × ${h * scale} px`;
}
$('open-export').addEventListener('click', () => {
  $('export-status').textContent = '';
  updateExport();
  $('export-dialog').showModal();
});
$('format').addEventListener('change', updateExport);
$('scale').addEventListener('change', updateExport);
async function raster(vector, width, height, format) {
  const url = URL.createObjectURL(vector);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    if (format !== 'PNG') {
      context.fillStyle = '#fff';
      context.fillRect(0, 0, width, height);
    }
    context.drawImage(image, 0, 0, width, height);
    return await new Promise((resolve, reject) => canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error('Image encoding failed.')), format === 'PNG' ? 'image/png' : 'image/jpeg', .95));
  } finally {
    URL.revokeObjectURL(url);
  }
}
function pdf(jpeg, width, height) {
  const w = (width * .75).toFixed(2);
  const h = (height * .75).toFixed(2);
  const stream = `q\n${w} 0 0 ${h} 0 0 cm\n/Flag Do\nQ\n`;
  const encoder = new TextEncoder();
  const parts = [];
  const offsets = [];
  let length = 0;
  function append(part) {
    const bytes = typeof part === 'string' ? encoder.encode(part) : part;
    parts.push(bytes);
    length += bytes.byteLength;
  }
  function entry(...data) {
    offsets.push(length);
    append(`${offsets.length} 0 obj\n`);
    data.forEach(append);
    append('\nendobj\n');
  }
  append('%PDF-1.4\n');
  entry('<< /Type /Catalog /Pages 2 0 R >>');
  entry('<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
  entry(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${w} ${h}] /Resources << /XObject << /Flag 4 0 R >> >> /Contents 5 0 R >>`);
  entry(`<< /Type /XObject /Subtype /Image /Width ${width} /Height ${height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.byteLength} >>\nstream\n`, jpeg, '\nendstream');
  entry(`<< /Length ${stream.length} >>\nstream\n${stream}endstream`);
  const xref = length;
  append(`xref\n0 ${offsets.length + 1}\n0000000000 65535 f \n`);
  offsets.forEach((offset) => append(`${String(offset).padStart(10, '0')} 00000 n \n`));
  append(`trailer\n<< /Size ${offsets.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  return new Blob(parts, {type:'application/pdf'});
}
$('download').addEventListener('click', async () => {
  const button = $('download');
  const status = $('export-status');
  const format = $('format').value;
  const scale = Number($('scale').value);
  const file = basename() + '.' + format.toLowerCase();
  status.textContent = 'Preparing download…';
  button.disabled = true;
  try {
    const vector = new Blob([svg(doc)], {type: 'image/svg+xml;charset=utf-8'});
    let output = vector;
    if (format !== 'SVG') {
      const [w, h] = dimensions(doc).map((side) => side * scale);
      output = await raster(vector, w, h, format);
      if (format === 'PDF') output = pdf(await output.arrayBuffer(), w, h);
    }
    downloadBlob(output, file);
    status.textContent = 'Download ready.';
  } catch {
    status.textContent = 'Export failed. Try a lower resolution or download as SVG.';
  } finally {
    button.disabled = false;
  }
});
render();
