import {patternPresets} from './patterns.js';
import {colorButton, installColorPicker, standardColors, syncColorButtons} from './color-picker.js';
import {MAX_LAYERS, blank, canRepeat, clone, color, copiesOf, dimensions, escapes, field, fields, isField, metrics, normalize, normalizeLayer, num, object, openingFlag, randomFlag, randomStyles, shapes, svg, templateRegions, templates, uid} from './flags.js';
import {generatorFields, gridDefaults, readFields, repeatSettings, shapeDefaults} from './artwork.js';
import {parsePaint, readSvg} from './vector.js';
import {artFor, flagCatalog, importedVector, symbolCatalog} from './library.js';
import {checkInput, colorPanel, dimensionEdit, numberInput, propertiesMarkup} from './inspector.js';
import {makeProject, openLibrary, projectList, restoreProject, setActive, writeProject} from './projects.js';
import {downloadBlob, fileStem, setupExport} from './export.js';

const $ = (id) => document.getElementById(id);
const editor = $('editor');
const drawing = $('flag');
const stage = $('drawing-area');
const mobile = matchMedia('(max-width: 720px), (hover: none) and (pointer: coarse) and (max-height: 540px)');
const temporarySession = new URLSearchParams(location.search).get('storage') === 'off';
const temporaryStatus = 'Temporary session · Save a project file to keep changes';
const deviceStorage = temporarySession ? null : getDeviceStorage();
const selection = new Set();
const history = [];
const future = [];
let doc = normalize(openingFlag);
let selected = null;
let activePanel = 'templates';
let activeCategory = 'random';
let documentLibrary;
let currentProject;
let queuedWrite = Promise.resolve();
let stateVersion = 0;
let noticeTimer;
let drag = null;
let smartLines = null;
let replacingSource = null;
let newField = false;
let alignTo = 'selection';
let drawEnabled = false;
let space = false;
let previewPaint = null;
let colorPreview = null;
let dragLayer = null;

function getDeviceStorage() {
  try {return window.localStorage;} catch {return null;}
}
const grid = loadGrid();
function loadGrid() {
  let previous;
  try {previous=JSON.parse(deviceStorage?.getItem('glavier:grid') || 'null');} catch {return {...gridDefaults};}
  if (!previous) return {...gridDefaults};
  return {
    ...gridDefaults,visible:previous.visible===true,columns:Math.round(num(previous.columns,1,48,6)),
    rows:Math.round(num(previous.rows,1,48,4)),diagonal:previous.diagonal===true,
    color:color(previous.color,gridDefaults.color),width:num(previous.width,1,8,1),
    opacity:num(previous.opacity,5,100,55),snap:previous.snap===true,snapGrid:previous.snapGrid!==false,
    snapEdges:previous.snapEdges!==false,snapObjects:previous.snapObjects!==false,
  };
}
function saveGrid() {
  try {deviceStorage?.setItem('glavier:grid',JSON.stringify(grid));} catch { /* Canvas settings remain available this session. */ }
}
const colorsRecent = loadRecent();
function loadRecent() {
  try {
    const stored=JSON.parse(deviceStorage?.getItem('glavier:recent-colors') || '[]');
    return Array.isArray(stored) ? stored.filter((value)=>parsePaint(value)===value && value!=='none').slice(0,8) : [];
  } catch {return [];}
}
const basePalettes = {
  Standard:standardColors,
  Maritime:['#ffffff','#002b5c','#0067a8','#c8102e','#e6a500','#006c67'],
  Heraldic:['#a00024','#ffffff','#003b80','#e6a600','#00603d','#111111'],
  Earth:['#c48a31','#364733','#a44132','#97531e','#383646','#203a45'],
};
const palettes = Object.assign(Object.create(null),basePalettes,loadPalettes());
function loadPalettes() {
  try {
    const entries = JSON.parse(deviceStorage?.getItem('glavier:palettes') || '{}');
    return Object.fromEntries(Object.entries(entries).filter(([,list]) => Array.isArray(list) && list.length && list.every((item) => parsePaint(item) === item && item !== 'none')));
  } catch { return {}; }
}
const strokes = {
  layers: 'm2 7 10-5 10 5-10 5-10-5zm0 5 10 5 10-5M2 17l10 5 10-5',
  globe: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM2 12h20M12 2c4 4 4 16 0 20-4-4-4-16 0-20z',
  flag: 'M4 22V3c6-4 10 4 16 0v12c-6 4-10-4-16 0',
  moon: 'M15 3A9 9 0 1 0 20 18a8 8 0 0 1-5-15zM18 5v6m-3-3h6',
  sun: 'M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2',
  sail: 'M12 2v15H4L12 2zm2 5 5 10h-5M3 20h18l-2 2H5z',
  wrench: 'M20.5 3.5 16 8l-3-3-9 9-1 3 3 3 3-1 9-9a5 5 0 0 0 2.5-6.5z',
  palette: 'M21 11a9 9 0 1 0-9 10h2a2 2 0 0 0 1.6-3.2 1.5 1.5 0 0 1 1.2-2.4H18a3 3 0 0 0 3-3zM7 9h.1M11 6h.1M16 8h.1M6 14h.1',
  gear: 'M10 3h4l1 3 2 1 3-.5 2 3-2 2v2l2 2-2 3-3-.5-2 1-1 3h-4l-1-3-2-1-3 .5-2-3 2-2v-2l-2-2 2-3L7 7l2-1 1-3zm5 9a3 3 0 1 1-6 0 3 3 0 0 1 6 0z',
  help: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0zM9 9a3 3 0 1 1 3 3v2m0 3h.01',
  shuffle: 'M3 5h3c5 0 7 14 12 14h3m-3-3 3 3-3 3M3 19h3c5 0 7-14 12-14h3m-3-3 3 3-3 3',
  check: 'm5 12 4 4L19 6',
  magnet: 'M5 4h4v9a3 3 0 0 0 6 0V4h4v9a7 7 0 0 1-14 0V4zm0 4h4m6 0h4',
  select: 'M5 8v8m14-8v8M8 5h8M8 19h8M3 3h4v4H3zm14 0h4v4h-4zM3 17h4v4H3zm14 0h4v4h-4z',
  fullscreen: 'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',
  shield: 'M12 22C6 19 3 15 3 9V4l9-2 9 2v5c0 6-3 10-9 13zm0-19v17',
  download: 'M12 3v12m-4-4 4 4 4-4M5 15v5h14v-5', undo: 'M9 14 4 9l5-5M4 9h9a6 6 0 0 1 6 6v3',
  redo: 'm15 14 5-5-5-5m5 5h-9a6 6 0 0 0-6 6v3', dice: 'M4 4h16v16H4zM8 8h.01M12 12h.01M16 16h.01',
  plus: 'M12 5v14M5 12h14', layout: 'M4 5h16v14H4zM4 10h16M4 14h16',
  shape: 'M9 3 3 13h12L9 3zm6 10h6v8h-8v-6', star: 'm12 3 2.8 5.8 6.4.9-4.6 4.5 1.1 6.4-5.7-3-5.7 3 1.1-6.4-4.6-4.5 6.4-.9z',
  text: 'M4 6V4h16v2M12 4v16m-4 0h8', image: 'M4 4h16v16H4zm0 13 5-5 4 4 3-3 4 4M15 9h.01',
  grid: 'M4 4h16v16H4zM4 12h16M12 4v16', up: 'm6 14 6-6 6 6', down: 'm6 10 6 6 6-6', right: 'M4 12h15m-6-6 6 6-6 6',
  folder: 'M3 6h7l2 3h9v11H3z', external: 'M14 4h6v6m0-6-8 8m6 1v7H4V6h7', close: 'm6 6 12 12m0-12L6 18', eye: 'M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6zm10-2a2 2 0 1 0 0 4 2 2 0 0 0 0-4z',
  hide: 'm4 4 16 16M3 12s3-6 9-6 9 6 9 6a15 15 0 0 1-2 2.5M6 16a11 11 0 0 0 6 2 10 10 0 0 0 3-.45',
  copy: 'M8 8h12v12H8zM16 8V4H4v12h4',
  trash: 'M4 7h16M6 7l1 14h10l1-14M9 7V4h6v3m-5 4v6m4-6v6',
  edit: 'm4 17 11-11 3 3L7 20H4zm10-10 3-3 3 3-3 3',
  lock: 'M6 11h12v10H6zM8 11V8a4 4 0 1 1 8 0v3m-4 4v2',
  unlock: 'M6 11h12v10H6zM8 11V8a4 4 0 0 1 7-2m-3 9v2',
  dots: 'M5 12h.01m7 0h.01m7 0h.01',
};
const icon = (name) => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="${strokes[name]}"/></svg>`;
const glyph = (name) => `<span class="icon">${icon(name)}</span>`;
document.querySelectorAll('[data-icon]').forEach((node) => {
  node.classList.add('icon-host');
  node.insertAdjacentHTML('beforeend',glyph(node.dataset.icon));
});

function notify(text) {
  clearTimeout(noticeTimer);
  $('notice').textContent = text;
  $('notice').hidden = false;
  noticeTimer = setTimeout(() => { $('notice').hidden = true; },4300);
}
function persist() {
  stateVersion++;
  if (!documentLibrary || !currentProject) {
    $('save-state').textContent = temporarySession ? temporaryStatus : 'Save a project file to keep these changes';
    return;
  }
  const record = {...currentProject,doc:clone(doc),updated:Date.now()};
  currentProject = record;
  const version = stateVersion;
  $('save-state').textContent = 'Saving…';
  queuedWrite = queuedWrite.catch(() => {}).then(() => writeProject(documentLibrary,record));
  queuedWrite.then(() => {
    if (version === stateVersion) $('save-state').textContent = 'Saved in this browser';
  }, () => {
    if (version === stateVersion) $('save-state').textContent = 'Browser save failed. Save a project file.';
  });
}
function snapState(source=doc) { return {doc:clone(source),selection:[...selection],selected}; }
function restoreState(state) {
  doc = state.doc;
  selection.clear();
  state.selection.forEach((id) => selection.add(id));
  selected = state.selected;
}
function remember(before) {
  history.push(before);
  if (history.length > 32) history.shift();
  future.length = 0;
  persist();
}
function commit(update, options={}) {
  finishPaint();
  const before = snapState();
  update();
  if ('ids' in options) setSelection(options.ids);
  if (options.changed !== false && JSON.stringify(before.doc) !== JSON.stringify(doc)) remember(before);
  render();
}
function travel(from,to) {
  finishPaint();
  if (!from.length) return;
  to.push(snapState());
  restoreState(from.pop());
  persist();
  render();
}
function replace(next) {
  commit(() => { doc = normalize(next); },{ids:[]});
}
function setSelection(ids) {
  selection.clear();
  ids.forEach((id) => selection.add(id));
  selected = ids.at(-1) ?? null;
}
function pick(layer,multi=false,includeGroup=true) {
  if (!layer) return setSelection([]);
  const group = includeGroup && layer.group ? doc.layers.filter((item) => item.group===layer.group && !item.hidden).map(({id}) => id) : [layer.id];
  if (!multi) setSelection(group);
  else if (group.every((id) => selection.has(id))) group.forEach((id) => selection.delete(id));
  else group.forEach((id) => selection.add(id));
  selected = selection.has(layer.id) ? layer.id : [...selection].at(-1) ?? null;
}
const selectedLayer = () => doc.layers.find((layer) => layer.id===selected);
const chosen = () => doc.layers.filter((layer) => selection.has(layer.id));
const unlocked = () => chosen().filter((layer) => !layer.locked);
const movable = (layer) => !layer.locked && !isField(layer) && !layer.fit;
const editableColors = (layer) => layer.type!=='image' && layer.colors.length;
function paintLayer() {
  const layers=unlocked();
  return layers.find((layer)=>layer.id===selected && editableColors(layer)) || layers.find(editableColors);
}

function draw() {
  const preview=colorPreview;
  const data=preview?.id==='background' ? {...doc,background:preview.paint,transparent:false} : preview?.layer ?
    {...doc,layers:doc.layers.map((layer)=>{
      if (!selection.has(layer.id) || layer.locked || layer.type==='image') return layer;
      if ('paint' in preview.layer) return {...layer,colors:layer.colors.map((fill,i)=>i===Number(preview.layer.paint)?preview.paint:fill)};
      if ('stopColor' in preview.layer && layer.gradient) return {...layer,gradient:{...layer.gradient,stops:layer.gradient.stops.map((stop,i)=>i===Number(preview.layer.stopColor)?{...stop,color:preview.paint}:stop)}};
      return preview.layer.property==='stroke'?{...layer,stroke:preview.paint}:layer;
    })} : doc;
  const viewGrid=preview?.isGrid?{...grid,color:preview.paint}:grid;
  drawing.innerHTML = svg(data,{prefix:'preview',selected:[...selection],grid:viewGrid,lines:smartLines,interactive:true});
  if (drag?.mode==='draw') {
    const path = document.createElementNS('http://www.w3.org/2000/svg','polyline');
    path.setAttribute('points',drag.points.map(([x,y])=>x+','+y).join(' '));
    path.setAttribute('stroke',drag.fill);
    path.setAttribute('stroke-width',drag.width);
    path.setAttribute('stroke-linecap','round');
    path.setAttribute('stroke-linejoin','round');
    path.setAttribute('fill','none');
    path.setAttribute('opacity',drag.opacity/100);
    drawing.querySelector('svg > g[clip-path]').append(path);
  }
}
function fit() {
  const [w,h] = dimensions(doc);
  const rect = getComputedStyle(stage);
  const width = stage.clientWidth-parseFloat(rect.paddingLeft)-parseFloat(rect.paddingRight);
  const height = stage.clientHeight-parseFloat(rect.paddingTop)-parseFloat(rect.paddingBottom);
  const zoom = Number($('zoom').value);
  drawing.style.width = Math.max(0,Math.min(width,height*w/h))*zoom/100+'px';
  drawing.style.aspectRatio = w+' / '+h;
  $('zoom-value').value = zoom+' %';
}
new ResizeObserver(fit).observe(stage);

function render() {
  const live = new Set(doc.layers.map(({id}) => id));
  for (const id of selection) if (!live.has(id)) selection.delete(id);
  if (!live.has(selected)) selected = [...selection].at(-1) ?? null;
  const [w,h] = dimensions(doc);
  for (const [id,value] of [['title',doc.title],['ratio',doc.ratio],['ratio-width',doc.customWidth],['ratio-height',doc.customHeight],['silhouette',doc.silhouette],['background',doc.background]]) $(id).value=value;
  $('transparent').checked=doc.transparent;
  syncColorButtons($('background').parentElement);
  $('custom-ratio').hidden=doc.ratio!=='custom';
  $('size').textContent=w+' × '+h+' px';
  $('ratio-readout').textContent=doc.ratio==='custom' ? doc.customWidth+':'+doc.customHeight : doc.ratio;
  $('undo').disabled=!history.length;
  $('redo').disabled=!future.length;
  $('raise').disabled=!unlocked().length;
  $('lower').disabled=!unlocked().length;
  $('snap').setAttribute('aria-pressed',String(grid.snap));
  const colors=paintLayer();
  renderToolbarColors(colors);
  $('selection-bar').hidden=!selection.size;
  for (const button of $('selection-bar').querySelectorAll('[data-command]')) {
    const command=button.dataset.command;
    if (command==='repeat') button.disabled=selection.size!==1 || !selectedLayer() || selectedLayer().locked || (!canRepeat(selectedLayer()) && selectedLayer().type!=='repeat');
    else if (command==='color') button.disabled=!colors;
    else button.disabled=command!=='arrange' && !unlocked().length;
  }
  fit();
  draw();
  renderLayers();
  renderInspector(colors);
  renderShape();
}
function renderToolbarColors(layer) {
  const toolbar=$('toolbar-colors');
  const colors=layer?.colors ?? [];
  const scroll=toolbar.scrollLeft;
  toolbar.hidden=!colors.length;
  toolbar.innerHTML=colors.map((fill,i)=>colorButton(fill,colors.length===1?'Fill color':'Color '+(i+1),'data-paint="'+i+'"')).join('');
  syncColorButtons(toolbar);
  toolbar.scrollLeft=scroll;
}
$('toolbar-colors').addEventListener('change',({target})=>{
  if (!('paint' in target.dataset)) return;
  applyPaint(Number(target.dataset.paint),target.value);
  restoreFocus($('toolbar-colors'),target);
});
function renderInspector(colors=paintLayer()) {
  $('properties').innerHTML=propertiesMarkup(doc,selectedLayer(),chosen(),alignTo);
  $('color-selection').innerHTML=colorPanel(colors,selection.size>1,colorsRecent);
  for (const button of $('color-selection').querySelectorAll('[data-recent]')) button.style.setProperty('--swatch',button.dataset.recent);
  syncColorButtons($('tool-panel'));
  if (activePanel==='colors') renderDocumentColors();
}

function layerButton(label,glyphName,action,id) {
  return `<button type="button" class="icon-button" data-layer-action="${action}" data-id="${id}" title="${escapes(label)}" aria-label="${escapes(label)}">${glyph(glyphName)}</button>`;
}
function renderLayers() {
  const query = $('layer-search').value.trim().toLowerCase();
  const list = $('layers');
  const oldScroll = list.scrollTop;
  const contents = [...doc.layers].reverse().filter(({name}) => name.toLowerCase().includes(query)).map((layer) => {
    const {name,id,group,locked,hidden} = layer;
    const groupLabel = group ? ' · Group' : '';
    return `<li class="layer${selection.has(id) ? ' active' : ''}" data-row="${id}" data-locked="${locked}" draggable="${!locked}"><button type="button" class="layer-label" data-select="${id}" aria-pressed="${selection.has(id)}" title="${escapes(name+groupLabel)}"><span class="swatch" data-fill="${layer.colors[0] || '#3b4250'}"></span><span>${escapes(name+groupLabel)}</span></button>${layerButton((locked?'Unlock ':'Lock ')+name,locked?'lock':'unlock','lock',id)}${layerButton((hidden?'Show ':'Hide ')+name,hidden?'hide':'eye','hide',id)}${locked ? '' : layerButton('Delete '+name,'trash','delete',id)}</li>`;
  }).join('');
  list.innerHTML=contents || '<li class="empty">No matching layers.</li>';
  for (const chip of list.querySelectorAll('[data-fill]')) chip.style.setProperty('--swatch',chip.dataset.fill);
  list.scrollTop=oldScroll;
}
function focusLayer(id) { (id && $('layers').querySelector(`[data-select="${id}"]`) || stage).focus({preventScroll:true}); }
$('layer-search').addEventListener('input',renderLayers);
$('layers').addEventListener('click',(event) => {
  const button=event.target.closest('button');
  if (!button) return;
  const id=button.dataset.select || button.dataset.id;
  const layer=doc.layers.find((item)=>item.id===id);
  if (!layer) return;
  if (button.dataset.select) {
    finishPaint();
    pick(layer,event.shiftKey || multiOn(),!event.altKey);
    render();
    focusLayer(id);
  } else if (button.dataset.layerAction==='delete') {
    removeLayers([layer]);
  } else {
    const key=button.dataset.layerAction==='lock' ? 'locked' : 'hidden';
    commit(()=>{layer[key]=!layer[key];});
    $('layers').querySelector(`[data-layer-action="${button.dataset.layerAction}"][data-id="${id}"]`)?.focus();
  }
});
$('layers').addEventListener('dragstart',(event) => {
  const id=event.target.closest('[draggable="true"]')?.dataset.row;
  if (!id) return;
  dragLayer=id;
  event.dataTransfer?.setData('text/plain',id);
});
$('layers').addEventListener('dragover',(event)=>{
  if (!dragLayer) return;
  const row=event.target.closest('[data-row]');
  if (!row || row.dataset.row===dragLayer) return;
  event.preventDefault();
  $('layers').querySelector('.drop-target')?.classList.remove('drop-target');
  row.classList.add('drop-target');
});
$('layers').addEventListener('dragend',()=>{
  dragLayer=null;
  $('layers').querySelector('.drop-target')?.classList.remove('drop-target');
});
$('layers').addEventListener('drop',(event)=>{
  if (!dragLayer) return;
  const targetId=event.target.closest('[data-row]')?.dataset.row;
  if (!targetId || targetId===dragLayer) return;
  event.preventDefault();
  const layer=doc.layers.find(({id})=>id===dragLayer);
  const target=doc.layers.find(({id})=>id===targetId);
  if (!layer || layer.locked || !target) return;
  const moving=layer.group ? doc.layers.filter((part)=>part.group===layer.group && !part.locked) : [layer];
  if (moving.includes(target)) return;
  commit(()=>{
    doc.layers=doc.layers.filter((part)=>!moving.includes(part));
    const top=Boolean(target.group);
    const anchor=top ? doc.layers.findLastIndex((part)=>part.group===target.group) : doc.layers.indexOf(target);
    doc.layers.splice(anchor+1,0,...moving);
  });
  dragLayer=null;
});

function uniqueLayers(layers,offset=0) {
  const groups=new Map();
  return layers.map((entry)=>{
    const layer=clone(entry);
    layer.id=uid();
    if (layer.group) {
      if (!groups.has(layer.group)) groups.set(layer.group,uid());
      layer.group=groups.get(layer.group);
    }
    if (movable(layer)) { layer.x+=offset; layer.y+=offset; }
    return layer;
  });
}
function appendLayers(layers, show=true) {
  if (doc.layers.length+layers.length>MAX_LAYERS) {
    notify('This flag can hold '+MAX_LAYERS+' layers. Delete layers or keep the symbols in a field.');
    return;
  }
  if (show && !mobile.matches) showPanel('position');
  commit(()=>{doc.layers.push(...layers);},{ids:layers.map(({id})=>id)});
}
function removeLayers(layers=unlocked()) {
  const ids=new Set(layers.filter(({locked})=>!locked).map(({id})=>id));
  if (!ids.size) return;
  const first=doc.layers.findIndex(({id})=>ids.has(id));
  const rest=doc.layers.filter(({id})=>!ids.has(id));
  const next=rest[Math.min(first,rest.length-1)];
  commit(()=>{doc.layers=rest;},{ids:next ? [next.id] : []});
  focusLayer(activePanel==='position' && !($('tool-panel').hidden) ? next?.id : null);
  notify(ids.size===1 ? 'Layer deleted. Undo to restore it.' : ids.size+' layers deleted. Undo to restore them.');
}
function duplicateLayers() {
  const layers=uniqueLayers(unlocked(),2);
  layers.forEach((layer)=>{layer.name=(layer.name+' copy').slice(0,60);});
  if (layers.length) appendLayers(layers,false);
}
function reorder(direction) {
  const moving=unlocked();
  if (!moving.length) return;
  commit(()=>{
    const keep=doc.layers.filter((layer)=>!moving.includes(layer));
    if (direction==='front') doc.layers=[...keep,...moving];
    else if (direction==='back') doc.layers=[...moving,...keep];
    else {
      const pivot=direction===1 ? doc.layers.findLastIndex((layer)=>moving.includes(layer)) : doc.layers.findIndex((layer)=>moving.includes(layer));
      const adjacent=doc.layers[pivot+direction];
      if (adjacent) keep.splice(keep.indexOf(adjacent)+(direction===1 ? 1 : 0),0,...moving);
      if (adjacent) doc.layers=keep;
    }
  });
}
function layerBounds(layer,w,h) {
  const m=metrics(layer,w,h);
  const t=(layer.rotation || 0)*Math.PI/180;
  const x=(Math.abs(Math.cos(t))*m.width+Math.abs(Math.sin(t))*m.height)/2;
  const y=(Math.abs(Math.sin(t))*m.width+Math.abs(Math.cos(t))*m.height)/2;
  return {layer,m,x,y};
}
function arrange(mode) {
  const group=chosen().filter(movable);
  if (!group.length) return;
  const [w,h]=dimensions(doc);
  const positions=group.map((layer)=>layerBounds(layer,w,h));
  const axis=['left','right','center-x','distribute-x'].includes(mode) ? 'x' : 'y';
  const edge=['left','top'].includes(mode) ? -1 : ['right','bottom'].includes(mode) ? 1 : 0;
  const span=axis==='x' ? w : h;
  if (mode.startsWith('distribute')) {
    if (positions.length<3) {notify('Select at least three movable layers to distribute them.');return;}
    positions.sort((a,b)=>a.m[axis]-b.m[axis]);
    const min=positions[0].m[axis]-positions[0][axis];
    const max=positions.at(-1).m[axis]+positions.at(-1)[axis];
    const gap=(max-min-positions.reduce((sum,b)=>sum+2*b[axis],0))/(positions.length-1);
    let cursor=min;
    commit(()=>{for (const box of positions) {box.layer[axis]=(cursor+box[axis])*100/span;cursor+=box[axis]*2+gap;}});
    return;
  }
  const useCanvas=alignTo==='canvas' || group.length===1;
  const min=useCanvas ? 0 : Math.min(...positions.map((b)=>b.m[axis]-b[axis]));
  const max=useCanvas ? span : Math.max(...positions.map((b)=>b.m[axis]+b[axis]));
  const target=edge<0 ? min : edge>0 ? max : (min+max)/2;
  commit(()=>{for (const box of positions) box.layer[axis]=(target-edge*box[axis])*100/span;});
}

function restoreFocus(container,node) {
  const key=[...node.attributes].find((attr)=>attr.name.startsWith('data-') && attr.name!=='data-color-picker');
  if (!key) return;
  [...container.querySelectorAll('['+key.name+']')].find((next)=>next.getAttribute(key.name)===key.value)?.focus({preventScroll:true});
}
function addRecent(value) {
  if (!value || value==='none') return;
  const pos=colorsRecent.indexOf(value);
  if (pos!==-1) colorsRecent.splice(pos,1);
  colorsRecent.unshift(value);
  colorsRecent.length=Math.min(8,colorsRecent.length);
  try {deviceStorage?.setItem('glavier:recent-colors',JSON.stringify(colorsRecent));} catch { /* Colors remain available this session. */ }
}
function finishPaint() {
  if (!previewPaint) return;
  const {before,value}=previewPaint;
  previewPaint=null;
  if (JSON.stringify(before.doc)!==JSON.stringify(doc)) {
    addRecent(value);
    remember(before);
  }
}
function livePaint(index,value,isStop=false) {
  if (!previewPaint) previewPaint={before:snapState(),value};
  previewPaint.value=value;
  for (const layer of unlocked()) {
    if (isStop) {
      if (layer.gradient?.stops[index]) layer.gradient.stops[index].color=value;
    } else if (layer.type!=='image' && index<layer.colors.length) layer.colors[index]=value;
  }
  draw();
}
function applyPaint(index,value) {
  addRecent(value);
  commit(()=>{
    for (const layer of unlocked()) {
      if (layer.type!=='image' && index<layer.colors.length) layer.colors[index]=value;
    }
  });
}
function replaceColors(from,to) {
  if (!from || !to || to==='none') {notify('Enter valid HEX or RGB colors.');return;}
  const map=(value)=>value===from ? to : value;
  commit(()=>{
    doc.background=map(doc.background);
    for (const layer of doc.layers.filter((entry)=>!entry.locked)) {
      layer.colors=layer.colors.map(map);
      layer.stroke=map(layer.stroke);
      for (const stop of layer.gradient?.stops || []) stop.color=map(stop.color);
    }
  });
}
const normalizePattern = (layer) => Object.assign(layer,normalizeLayer(layer));
function updateProperty(layer,key,target) {
  const number=()=>num(target.value,Number(target.min),Number(target.max),layer[key] ?? Number(target.min));
  const [w,h]=dimensions(doc);
  if (key==='name') layer.name=target.value.trim().slice(0,60)||layer.name;
  else if (key==='text') layer.text=target.value.slice(0,160);
  else if (['textStyle','font','align','stroke'].includes(key)) layer[key]=target.value;
  else if (key==='pixel-width' || key==='pixel-height') dimensionEdit(layer,key,number(),doc);
  else if (key==='pixel-x') layer.x=number()*100/w;
  else if (key==='pixel-y') layer.y=number()*100/h;
  else if (key==='gradient-type') {
    if (target.value==='solid') delete layer.gradient;
    else layer.gradient={angle:layer.gradient?.angle || 0,type:target.value,stops:layer.gradient?.stops || [{color:layer.colors[0],offset:0},{color:'#ffffff',offset:100}]};
  } else if (key==='gradient-angle') {
    if (layer.gradient) layer.gradient.angle=number();
  } else if (target.type==='checkbox') layer[key]=target.checked;
  else layer[key]=number();
}
for (const container of [$('properties'),$('color-selection')]) {
  container.addEventListener('input',({target})=>{
    const type=target.dataset;
    if ('paint' in type) livePaint(Number(type.paint),target.value);
    else if ('stopColor' in type) livePaint(Number(type.stopColor),target.value,true);
  });
  container.addEventListener('change',({target})=>{
    const type=target.dataset;
    const layer=selectedLayer();
    if (type.alignment) {alignTo=target.value;return;}
    if ('paint' in type || 'stopColor' in type) {
      if (!previewPaint) livePaint(Number(type.paint ?? type.stopColor),target.value,'stopColor' in type);
      finishPaint();
      render();
      restoreFocus(container,target);
      return;
    }
    if ('exact' in type) {
      const paint=parsePaint(target.value);
      if (!paint || paint==='none') {target.setAttribute('aria-invalid','true');notify('Enter a HEX color or three RGB channels.');return;}
      applyPaint(Number(type.exact),paint);
      restoreFocus(container,target);
      return;
    }
    if (!layer || layer.locked) return;
    commit(()=>{
      if (type.property) {
        const affected=type.property.startsWith('gradient-') || type.property==='stroke' || type.property==='strokeWidth' ? unlocked().filter((item)=>item.colors.length && item.type!=='image') : [layer];
        affected.forEach((item)=>updateProperty(item,type.property,target));
      } else if (type.layout) {
        layer.layout={...layer.layout,[type.layout]:target.type==='checkbox' ? target.checked : target.value};
        layer.layout=repeatSettings(layer.layout);
      } else if (type.generator) {
        layer.generator={...readFields(layer.generator,generatorFields[layer.type]),...layer.generator,[type.generator]:target.type==='checkbox' ? target.checked : target.type==='number' ? Number(target.value) : target.value};
        normalizePattern(layer);
      } else if (type.pattern) {
        layer.pattern[type.pattern]=target.type==='checkbox' ? target.checked : target.type==='number' ? Number(target.value) : target.value;
        normalizePattern(layer);
      } else if ('weight' in type) {
        layer.pattern.weights[Number(type.weight)]=num(target.value,1,100,10);
      } else if ('stopPosition' in type) {
        const item=layer.gradient?.stops[Number(type.stopPosition)];
        if (item) {
          item.offset=num(target.value,0,100,item.offset);
          layer.gradient.stops.sort((a,b)=>a.offset-b.offset);
        }
      }
    });
    restoreFocus(container,target);
  });
}

function newRepeat(source,shape='Grid') {
  return normalizeLayer({...object(source.name+' field','repeat',source.colors[0],source.x,source.y,100,source.rotation),
    source,colors:source.colors,stroke:source.stroke,strokeWidth:source.strokeWidth,gradient:source.gradient,opacity:source.opacity,
    layout:repeatSettings({layout:shape,size:shape==='Ring'?9:Math.min(20,source.size)})});
}
function repeatSelected() {
  const layer=selectedLayer();
  if (!layer || layer.locked) return;
  if (layer.type==='repeat') {showPanel('position');render();return;}
  if (!canRepeat(layer)) return;
  const repeat=newRepeat(layer);
  commit(()=>{doc.layers.splice(doc.layers.indexOf(layer),1,repeat);},{ids:[repeat.id]});
  showPanel('position');
}
function splitRepeat(layer) {
  if (layer?.type!=='repeat' || layer.locked) return;
  const copies=copiesOf(layer,...dimensions(doc));
  if (doc.layers.length-1+copies.length>MAX_LAYERS) {notify('This field has too many copies to expand. Reduce its count first.');return;}
  commit(()=>{doc.layers.splice(doc.layers.indexOf(layer),1,...copies);},{ids:copies.map(({id})=>id)});
  notify('Field expanded to '+copies.length+' layers.');
}
function preset(layer,mode) {
  if (layer?.type!=='repeat') return;
  commit(()=>{layer.layout=repeatSettings({...layer.layout,...(mode==='ring-preset'?{layout:'Ring',count:12,radius:28,size:9}:
    {layout:mode==='stagger-preset'?'Staggered':'Grid',rows:3,columns:3,gapX:16,gapY:21,size:12,curve:0,width:100,height:100})});});
}
const alignCommands=new Set(['left','right','center-x','top','bottom','center-y','distribute-x','distribute-y']);
function dispatch(command) {
  finishPaint();
  const layer=selectedLayer();
  if (command==='color') {showPanel('colors');renderInspector();}
  else if (command==='arrange') {showPanel('position');renderInspector();}
  else if (command==='repeat') repeatSelected();
  else if (command==='delete') removeLayers();
  else if (command==='duplicate') duplicateLayers();
  else if (command==='front' || command==='back') reorder(command);
  else if (alignCommands.has(command)) arrange(command);
  else if (command==='split-repeat') splitRepeat(layer);
  else if (command.endsWith('-preset')) preset(layer,command);
  else if (command==='change-source' && layer?.type==='repeat') {
    replacingSource=layer.id;
    showPanel('symbols');
    notify('Choose the new source symbol.');
  } else if (command==='group' || command==='ungroup') {
    const layers=unlocked();
    if (command==='group' && layers.length<2) {notify('Select at least two layers to make a group.');return;}
    commit(()=>{
      const id=uid();
      for (const item of layers) {
        if (command==='group') item.group=id;
        else delete item.group;
      }
    });
  } else if (command==='toggle-lock' || command==='hide') {
    const list=command==='toggle-lock'?chosen():unlocked();
    const key=command==='hide'?'hidden':'locked';
    const value=!list.every((item)=>item[key]);
    commit(()=>{list.forEach((item)=>{item[key]=value;});});
  } else if (command==='replace-color') {
    replaceColors(parsePaint($('replace-color-from')?.value),parsePaint($('replace-color-to')?.value));
  } else if (command==='add-stop' && layer?.gradient?.stops.length<8) {
    commit(()=>{layer.gradient.stops.push({color:layer.colors[0],offset:50});layer.gradient.stops.sort((a,b)=>a.offset-b.offset);});
  }
}
document.addEventListener('click',(event)=>{
  const button=event.target.closest('button');
  if (!button) return;
  if (button.dataset.command) dispatch(button.dataset.command);
  if ('removeStop' in button.dataset) {
    const layer=selectedLayer();
    if (layer?.gradient?.stops.length>2) commit(()=>{layer.gradient.stops.splice(Number(button.dataset.removeStop),1);});
  }
  if (button.dataset.recent) applyPaint(0,button.dataset.recent);
});

function renderShape() {
  const options=doc.shapeOptions;
  const controls=[];
  if (['pennant','tapered'].includes(doc.silhouette)) controls.push(numberInput('taper','Taper begins (%)',options.taper,0,98,1,'outline'));
  if (['banner','swallowtail','tapered'].includes(doc.silhouette)) controls.push(numberInput('depth','Cut depth (%)',options.depth,1,95,1,'outline'));
  if (['banner','swallowtail'].includes(doc.silhouette)) controls.push(numberInput('tails','Tails',options.tails,doc.silhouette==='banner'?2:1,8,1,'outline'),numberInput('gap','Tail gap (%)',options.gap,0,30,1,'outline'));
  if (doc.silhouette==='rounded') controls.push(numberInput('round','Corner radius (%)',options.round,0,50,1,'outline'));
  $('shape-options').innerHTML=controls.join('');
}
$('shape-options').addEventListener('change',({target})=>{
  if (!target.dataset.outline) return;
  commit(()=>{doc.shapeOptions[target.dataset.outline]=num(target.value,Number(target.min),Number(target.max),doc.shapeOptions[target.dataset.outline]);});
  restoreFocus($('shape-options'),target);
});
for (const [id,key] of [['title','title'],['ratio','ratio'],['ratio-width','customWidth'],['ratio-height','customHeight'],['silhouette','silhouette'],['background','background'],['transparent','transparent']]) {
  $(id).addEventListener('change',({target})=>commit(()=>{
    if (key==='silhouette' && target.value!==doc.silhouette) doc.shapeOptions={...shapeDefaults,taper:target.value==='pennant'?0:shapeDefaults.taper,tails:target.value==='banner'?3:1};
    doc[key]=target.type==='checkbox'?target.checked:target.type==='number'?num(target.value,1,2400,doc[key]):target.value;
    if (key==='background') doc.transparent=false;
    if (key==='title') doc.title=doc.title.trim().slice(0,60)||'Untitled flag';
  }));
}
function renderGrid() {
  $('grid-options').innerHTML=
    checkInput('visible','Show grid',grid.visible,'grid')+
    `<div class="pair">${numberInput('columns','Columns',grid.columns,1,48,1,'grid')}${numberInput('rows','Rows',grid.rows,1,48,1,'grid')}</div>`+
    checkInput('diagonal','Show diagonals',grid.diagonal,'grid')+
    `<div class="pair">${numberInput('width','Line width',grid.width,1,8,1,'grid')}${numberInput('opacity','Opacity (%)',grid.opacity,5,100,1,'grid')}</div><div class="swatch-row">Line color ${colorButton(grid.color,'Grid line color','data-grid="color"')}</div>`+
    checkInput('snap','Enable snapping',grid.snap,'grid')+
    checkInput('snapGrid','Grid intersections',grid.snapGrid,'grid')+
    checkInput('snapEdges','Flag edges and centers',grid.snapEdges,'grid')+
    checkInput('snapObjects','Nearby layers',grid.snapObjects,'grid');
  syncColorButtons($('grid-options'));
}
$('grid-options').addEventListener('change',({target})=>{
  const key=target.dataset.grid;
  if (!key) return;
  grid[key]=target.type==='checkbox'?target.checked:target.type==='number'?Math.round(num(target.value,Number(target.min),Number(target.max),grid[key])):color(target.value);
  saveGrid();
  $('snap').setAttribute('aria-pressed',String(grid.snap));
  renderGrid();
  draw();
  restoreFocus($('grid-options'),target);
});
$('snap').addEventListener('click',()=>{
  grid.snap=!grid.snap;
  saveGrid();
  $('snap').setAttribute('aria-pressed',String(grid.snap));
  renderGrid();
});
renderGrid();

const pointers=new Map();
let gesture=null;
function multiOn() { return $('multi-select').getAttribute('aria-pressed')==='true'; }
$('multi-select').addEventListener('click',()=>{
  const enabled=!multiOn();
  $('multi-select').setAttribute('aria-pressed',String(enabled));
  if (!enabled && selected) setSelection([selected]);
  render();
});
$('raise').addEventListener('click',()=>reorder(1));
$('lower').addEventListener('click',()=>reorder(-1));
$('undo').addEventListener('click',()=>travel(history,future));
$('redo').addEventListener('click',()=>travel(future,history));
$('zoom').addEventListener('input',fit);
$('fit-view').addEventListener('click',()=>{
  $('zoom').value=100;
  stage.scrollTop=0;
  stage.scrollLeft=0;
  fit();
});
$('fullscreen').addEventListener('click',async()=>{
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await $('flag-stage').requestFullscreen();
  } catch { notify('Fullscreen is unavailable in this browser.'); }
});
function zoomAround(value,x,y) {
  const before=drawing.getBoundingClientRect();
  const u=(x-before.left)/(before.width || 1);
  const v=(y-before.top)/(before.height || 1);
  $('zoom').value=num(value,25,300,100);
  fit();
  const after=drawing.getBoundingClientRect();
  stage.scrollLeft+=after.left+u*after.width-x;
  stage.scrollTop+=after.top+v*after.height-y;
}
$('zoom').max='300';
stage.addEventListener('wheel',(event)=>{
  if (!(event.ctrlKey || event.metaKey)) return;
  event.preventDefault();
  zoomAround(Number($('zoom').value)*Math.exp(-event.deltaY*.004),event.clientX,event.clientY);
},{passive:false});
$('drawing-mode').addEventListener('click',()=>{
  drawEnabled=!drawEnabled;
  $('drawing-mode').setAttribute('aria-pressed',String(drawEnabled));
  stage.classList.toggle('draw-active',drawEnabled);
  if (drawEnabled) {setSelection([]);render();stage.focus({preventScroll:true});}
});

function canvasPoint(event,bounds=drawing.getBoundingClientRect(),size=dimensions(doc)) {
  return [(event.clientX-bounds.left)*size[0]/(bounds.width||1),(event.clientY-bounds.top)*size[1]/(bounds.height||1)];
}
function pointerGeometry() {
  const [a,b]=[...pointers.values()];
  return {x:(a[0]+b[0])/2,y:(a[1]+b[1])/2,distance:Math.hypot(a[0]-b[0],a[1]-b[1])};
}
stage.addEventListener('pointerdown',(event)=>{
  if (![0,1].includes(event.button)) return;
  const svgTarget=event.target.closest('svg');
  if (event.pointerType==='touch') {
    stage.setPointerCapture(event.pointerId);
    pointers.set(event.pointerId,[event.clientX,event.clientY]);
    if (pointers.size>1) {
      if (drag?.before) restoreState(drag.before);
      drag=null;
      gesture=pointerGeometry();
      draw();
      return;
    }
  }
  if (space || event.button===1) {
    stage.setPointerCapture(event.pointerId);
    drag={mode:'pan',id:event.pointerId,start:[event.clientX,event.clientY],top:stage.scrollTop,left:stage.scrollLeft};
    return;
  }
  if (!svgTarget || !drawing.contains(svgTarget)) {
    if (selection.size) {setSelection([]);render();}
    return;
  }
  stage.focus({preventScroll:true});
  const bounds=drawing.getBoundingClientRect();
  const size=dimensions(doc);
  const point=canvasPoint(event,bounds,size);
  if (drawEnabled) {
    stage.setPointerCapture(event.pointerId);
    drag={id:event.pointerId,mode:'draw',bounds,size,points:[point],
      fill:$('brush-color').value,width:num($('brush-size').value,1,100,10),opacity:num($('brush-opacity').value,1,100,100)};
    draw();
    return;
  }
  finishPaint();
  const target=event.target.closest('[data-layer]');
  const layer=doc.layers.find(({id})=>id===target?.dataset.layer);
  const handle=event.target.dataset.handle;
  const multi=event.shiftKey||multiOn();
  const already=layer && selection.has(layer.id);
  if (handle && layer && movable(layer)) {
    stage.setPointerCapture(event.pointerId);
    drag={mode:handle==='rotate'?'rotate':'resize', id:event.pointerId,before:snapState(),layer,bounds,size,point,
      m:metrics(layer,...size),rotation:layer.rotation,layout:layer.layout ? clone(layer.layout) : null,stretchX:layer.stretchX,stretchY:layer.stretchY};
    return;
  }
  if (!already || !multi && selection.size>1 && !layer.group) pick(layer,multi,!event.altKey);
  if (layer && movable(layer)) {
    stage.setPointerCapture(event.pointerId);
    drag={mode:'move',id:event.pointerId,before:snapState(),bounds,size,point,layer,
      items:chosen().filter(movable).map((item)=>({item,px:item.x,py:item.y,...layerBounds(item,...size)})),
      removeOnClick:multi && already,moved:false};
  } else if (multi && already) pick(layer,true,!event.altKey);
  render();
});
function snapOffset(axis,delta,dragState) {
  const [w,h]=dragState.size;
  const span=axis==='x'?w:h;
  const threshold=6*(axis==='x'?w/dragState.bounds.width:h/dragState.bounds.height);
  const reference=dragState.items.find((entry)=>entry.item===dragState.layer) || dragState.items[0];
  if (!reference) return {delta};
  const center=reference.m[axis]+delta;
  const current=[center,center-reference[axis],center+reference[axis]];
  const targets=[];
  if (grid.snapEdges) targets.push(0,span/2,span);
  if (grid.snapGrid && grid.visible) {
    const portions=axis==='x'?grid.columns:grid.rows;
    for (let i=0;i<=portions;i++) targets.push(i*span/portions);
  }
  if (grid.snapObjects) for (const layer of doc.layers) {
    if (layer.hidden || selection.has(layer.id) || isField(layer) || layer.fit) continue;
    const box=layerBounds(layer,w,h);
    targets.push(box.m[axis],box.m[axis]-box[axis],box.m[axis]+box[axis]);
  }
  let best=threshold;
  let line=null;
  let shift=0;
  for (const target of targets) for (const value of current) {
    const gap=target-value;
    if (Math.abs(gap)<best) {best=Math.abs(gap);line=target;shift=gap;}
  }
  return {delta:delta+shift,line};
}
stage.addEventListener('pointermove',(event)=>{
  if (pointers.has(event.pointerId)) pointers.set(event.pointerId,[event.clientX,event.clientY]);
  if (gesture && pointers.size>1) {
    const next=pointerGeometry();
    if (gesture.distance>1) zoomAround(Number($('zoom').value)*next.distance/gesture.distance,gesture.x,gesture.y);
    stage.scrollLeft+=gesture.x-next.x;
    stage.scrollTop+=gesture.y-next.y;
    gesture=next;
    return;
  }
  if (drag?.id!==event.pointerId) return;
  if (drag.mode==='pan') {
    stage.scrollLeft=drag.left+drag.start[0]-event.clientX;
    stage.scrollTop=drag.top+drag.start[1]-event.clientY;
    return;
  }
  const [x,y]=canvasPoint(event,drag.bounds,drag.size);
  const [w,h]=drag.size;
  if (drag.mode==='draw') {
    const last=drag.points.at(-1);
    if (drag.points.length<2400 && Math.hypot(x-last[0],y-last[1])>.5) {
      drag.points.push([num(x,0,w,0),num(y,0,h,0)]);
      draw();
    }
    return;
  }
  if (drag.mode==='rotate') {
    const angle=(a,b)=>Math.atan2(b-drag.m.y,a-drag.m.x)*180/Math.PI;
    const next=drag.rotation+angle(x,y)-angle(...drag.point);
    drag.layer.rotation=event.shiftKey ? Math.round(next/15)*15 : Math.round(next);
  } else if (drag.mode==='resize') {
    const rad=-drag.rotation*Math.PI/180;
    const local=(px,py)=>[(px-drag.m.x)*Math.cos(rad)-(py-drag.m.y)*Math.sin(rad),(px-drag.m.x)*Math.sin(rad)+(py-drag.m.y)*Math.cos(rad)];
    const start=local(...drag.point);
    const now=local(x,y);
    const sX=num(Math.abs(now[0]/start[0]),.05,12,1);
    const sY=num(Math.abs(now[1]/start[1]),.05,12,1);
    const locked=drag.layer.lockRatio && !event.altKey;
    const scale=locked ? num(Math.hypot(...now)/Math.hypot(...start),.05,12,1):null;
    if (drag.layout) {
      drag.layer.layout.width=num(drag.layout.width*(scale??sX),1,200,100);
      drag.layer.layout.height=num(drag.layout.height*(scale??sY),1,200,100);
    } else {
      drag.layer.stretchX=num(drag.stretchX*(scale??sX),.02,50,1);
      drag.layer.stretchY=num(drag.stretchY*(scale??sY),.02,50,1);
    }
  } else {
    const dx=x-drag.point[0],dy=y-drag.point[1];
    if (!drag.moved && Math.hypot(dx,dy)<2) return;
    drag.moved=true;
    const horizontal=grid.snap&&!event.altKey?snapOffset('x',dx,drag):{delta:dx};
    const vertical=grid.snap&&!event.altKey?snapOffset('y',dy,drag):{delta:dy};
    smartLines={x:horizontal.line,y:vertical.line};
    for (const move of drag.items) {
      move.item.x=Math.round((move.px+horizontal.delta*100/w)*100)/100;
      move.item.y=Math.round((move.py+vertical.delta*100/h)*100)/100;
    }
  }
  draw();
});
function endPointer(event) {
  pointers.delete(event.pointerId);
  if (pointers.size<2) gesture=null;
  if (drag?.id!==event.pointerId) return;
  const previous=drag;
  drag=null;
  smartLines=null;
  if (event.type==='pointercancel') {
    if (previous.before) restoreState(previous.before);
  } else if (previous.mode==='draw' && previous.points.length>1) {
    const [w,h]=previous.size;
    const max=Math.min(w,h);
    const xs=previous.points.map(([x])=>x);
    const ys=previous.points.map(([,y])=>y);
    const cx=(Math.min(...xs)+Math.max(...xs))/2;
    const cy=(Math.min(...ys)+Math.max(...ys))/2;
    const points=previous.points.map(([x,y])=>[(x-cx)*100/max,(y-cy)*100/max]);
    appendLayers([normalizeLayer({...object('Brush stroke','stroke',previous.fill,cx*100/w,cy*100/h,100),
      points,brush:previous.width*100/max,opacity:previous.opacity})],false);
  } else if (previous.before) {
    if (JSON.stringify(previous.before.doc)!==JSON.stringify(doc)) remember(previous.before);
    else if (previous.removeOnClick) pick(previous.layer,true,!event.altKey);
  }
  render();
}
for (const event of ['pointerup','pointercancel','lostpointercapture']) stage.addEventListener(event,endPointer);
function textEntry(node) { return node instanceof Element && Boolean(node.closest('input,select,textarea,[contenteditable],dialog')); }
document.addEventListener('keydown',(event)=>{
  if (event.key==='Escape' && !event.defaultPrevented && mobile.matches && !toolPanel.hidden && !document.querySelector('dialog[open]')) {
    event.preventDefault();
    closeMobilePanel();
    return;
  }
  if (textEntry(event.target)) return;
  const key=event.key.toLowerCase();
  const command=event.ctrlKey||event.metaKey;
  if (key===' ' && event.target===stage) {event.preventDefault();space=true;stage.classList.add('pan-active');}
  if (command && (key==='z'||key==='y')) {event.preventDefault();if(key==='y'||event.shiftKey) travel(future,history);else travel(history,future);}
  if (command && key==='d' && selection.size) {event.preventDefault();duplicateLayers();}
  if ((key==='delete'||key==='backspace') && selection.size) {event.preventDefault();removeLayers();}
  if (key==='escape') {
    if (newField || replacingSource) {newField=false;replacingSource=null;}
    else if (drawEnabled) $('drawing-mode').click();
    else {setSelection([]);render();}
  }
  const direction={arrowleft:[-1,0],arrowright:[1,0],arrowup:[0,-1],arrowdown:[0,1]}[key];
  if (direction && selection.size && editor.contains(event.target)) {
    const moving=chosen().filter(movable);
    if (!moving.length) return;
    event.preventDefault();
    const [w,h]=dimensions(doc);
    const step=event.shiftKey?10:1;
    commit(()=>{for (const layer of moving) {layer.x+=step*direction[0]*100/w;layer.y+=step*direction[1]*100/h;}});
  }
});
document.addEventListener('keyup',(event)=>{
  if (event.key===' ') {space=false;stage.classList.remove('pan-active');}
});
window.addEventListener('blur',()=>{space=false;stage.classList.remove('pan-active');});

const panelTools=[...document.querySelectorAll('[data-panel]')];
const sections=[...document.querySelectorAll('[data-section]')];
const categories=[...document.querySelectorAll('[data-category]')];
const toolPanel=$('tool-panel');
function showPanel(panel,open=true) {
  const changed=activePanel!==panel;
  activePanel=panel;
  editor.classList.toggle('panel-open',open);
  toolPanel.hidden=!open;
  for (const section of sections) section.hidden=section.dataset.section!==panel;
  for (const button of panelTools) {
    button.setAttribute('aria-controls','tool-panel');
    button.setAttribute('aria-expanded',String(open && button.dataset.panel===panel));
  }
  $('template-nav').hidden=!open||panel!=='templates';
  $('panel-toggle').setAttribute('aria-expanded',String(open));
  $('panel-toggle').setAttribute('aria-label',open?'Hide tool panel':'Show tool panel');
  if (changed) {
    const controls=panelTools.filter((button)=>button.dataset.panel===panel);
    $('panel-title').textContent=(controls.find((button)=>button.classList.contains('tool')) || controls[0]).textContent.trim();
    toolPanel.querySelector('.panel-scroll').scrollTop=0;
  }
  if (open && panel==='projects') renderProjects();
  if (open && panel==='symbols') renderSymbols();
  if (open && panel==='fields' && !$('field-grid').children.length) renderPatterns();
  if (open && panel==='colors') renderDocumentColors();
}
function closeMobilePanel() {
  if (activePanel==='symbols') {newField=false;replacingSource=null;}
  const trigger=panelTools.find((button)=>button.dataset.panel===activePanel && button.getClientRects().length);
  showPanel(activePanel,false);
  (trigger || stage).focus({preventScroll:true});
}
for (const button of panelTools) button.addEventListener('click',()=>{
  const panel=button.dataset.panel;
  const collapse=(mobile.matches || button.classList.contains('tool')) && activePanel===panel && !toolPanel.hidden;
  if (collapse && mobile.matches) closeMobilePanel();
  else showPanel(panel,!collapse);
});
$('close-panel').addEventListener('click',closeMobilePanel);
$('panel-toggle').addEventListener('click',()=>showPanel(activePanel,!editor.classList.contains('panel-open')));
mobile.addEventListener('change',({matches})=>showPanel(activePanel,!matches));

const tile=(name,mark,action,caption=name)=>{
  const button=document.createElement('button');
  button.type='button';
  button.className='tile';
  button.title=name;
  button.setAttribute('aria-label',name);
  button.innerHTML=`<span class="sample" aria-hidden="true">${mark}</span>${caption===null?'':`<span class="tile-label">${escapes(caption)}</span>`}`;
  button.addEventListener('click',action);
  return button;
};
const originalRegion=(title)=>Object.entries(templateRegions).find(([,names])=>names.includes(title))?.[0] ?? 'Other';
const localDesigns=templates.map((design)=>({title:design.title,region:originalRegion(design.title),design}));
let loadedFlags=null;
let templateLimit=36;
let templateGeneration=0;
let usingTemplate=false;
async function renderTemplates() {
  const generation=++templateGeneration;
  const query=$('template-search').value.trim().toLowerCase();
  const status=$('template-status');
  if (!loadedFlags) {
    status.textContent='Loading flag catalog…';
    try {loadedFlags=await flagCatalog();}
    catch { if(generation===templateGeneration) status.textContent='The full catalog could not load. Showing built-in designs.'; }
  }
  if(generation!==templateGeneration) return;
  const external=loadedFlags || [];
  const labels=new Set(external.map(({title})=>title.toLowerCase()));
  const filtered=[...external,...localDesigns.filter(({title})=>!labels.has(title.toLowerCase()))]
    .filter(({title,region})=>(activeCategory==='all'||activeCategory===region)&&title.toLowerCase().includes(query))
    .sort((a,b)=>a.title.localeCompare(b.title));
  const list=$('template-grid');
  list.replaceChildren();
  for (const [index,entry] of filtered.slice(0,templateLimit).entries()) {
    const mark=entry.design ? svg(entry.design,{prefix:'template-'+index}) : `<img src="${entry.path}" alt="" loading="lazy" decoding="async">`;
    list.append(tile(entry.title,mark,()=>applyTemplate(entry)));
  }
  if (loadedFlags) status.textContent=filtered.length?filtered.length+' flags':'No matching flags.';
  $('more-templates').hidden=templateLimit>=filtered.length;
}
async function applyTemplate(entry) {
  if (usingTemplate) return;
  usingTemplate=true;
  const status=$('template-status');
  const mode=$('template-mode').value;
  const version=stateVersion;
  status.textContent='Opening '+entry.title+'…';
  try {
    if (entry.design && mode==='replace') replace(entry.design);
    else if (entry.design) {
      const layers=uniqueLayers(entry.design.layers);
      const group=uid();
      layers.forEach((layer)=>{layer.group=group;});
      if (!entry.design.transparent) layers.unshift(normalizeLayer({...object('Background','pattern',entry.design.background),group,pattern:{mode:'Horizontal',count:1}}));
      appendLayers(layers,false);
    } else {
      const [w,h]=entry.ratio;
      const unit=Math.max(w,h)/1000;
      const base=mode==='replace'?{...blank(),title:entry.title,ratio:'custom',customWidth:w/unit,customHeight:h/unit,transparent:true}:doc;
      const artwork=await artFor(entry,dimensions(base),mode);
      if (version!==stateVersion) { status.textContent='The flag changed while loading. Select the template again.'; return; }
      if (mode==='replace') replace({...base,layers:artwork.layers});
      else appendLayers(artwork.layers,false);
      if (artwork.emblems) notify(artwork.emblems===1?'Emblem added as a movable layer.':artwork.emblems+' movable emblem layers added.');

    }
    if (mobile.matches && activePanel==='templates' && !toolPanel.hidden) {
      showPanel('templates',false);
      stage.focus({preventScroll:true});
    }
    status.textContent='Opened '+entry.title;
  } catch (error) { status.textContent=error.message || 'Could not open this flag.'; }
  finally {usingTemplate=false;}
}
function category(name) {
  activeCategory=name;
  for (const button of categories) button.setAttribute('aria-pressed',String(button.dataset.category===name));
  $('random-styles').hidden=name!=='random';
  $('country-templates').hidden=name==='random';
  $('template-region').value=name==='random'?'all':name;
  $('template-search').value='';
  templateLimit=36;
  if (name!=='random') renderTemplates();
  showPanel('templates');
}
for (const button of categories) button.addEventListener('click',()=>category(button.dataset.category));
$('template-region').addEventListener('change',({target})=>category(target.value));
$('template-search').addEventListener('input',()=>{templateLimit=36;renderTemplates();});
$('more-templates').addEventListener('click',()=>{templateLimit+=36;renderTemplates();});

const enabledStyles=new Set(Object.values(randomStyles).flat().filter(({title})=>title!=='Real flags'));
function toggleStyle(style,button,on) {
  if (on) enabledStyles.add(style);
  else enabledStyles.delete(style);
  button.setAttribute('aria-pressed',String(on));
}
for (const [index,[name,styles]] of Object.entries(randomStyles).entries()) {
  const group=document.createElement('section');
  group.className='style-group';
  group.innerHTML=`<div class="section-heading"><h2>${name}</h2><div class="group-actions"><button type="button" data-all aria-label="Select all ${name} styles">All</button>·<button type="button" data-none aria-label="Clear all ${name} styles">None</button></div></div><div class="tiles"></div>`;
  const buttons=styles.map((style,i)=>{
    const button=tile(style.title,svg(style,{prefix:'style-'+index+'-'+i}),()=>toggleStyle(style,button,!enabledStyles.has(style)));
    button.insertAdjacentHTML('beforeend',`<span class="tick" aria-hidden="true">${icon('check')}</span>`);
    toggleStyle(style,button,enabledStyles.has(style));
    return button;
  });
  group.querySelector('.tiles').append(...buttons);
  group.querySelector('[data-all]').addEventListener('click',()=>styles.forEach((style,i)=>toggleStyle(style,buttons[i],true)));
  group.querySelector('[data-none]').addEventListener('click',()=>styles.forEach((style,i)=>toggleStyle(style,buttons[i],false)));
  $('style-groups').append(group);
}
function randomize() {
  if (!enabledStyles.size) {category('random');notify('Select at least one random style.');return;}
  replace(randomFlag([...enabledStyles]));
  if (mobile.matches && activePanel==='templates' && !toolPanel.hidden) {
    showPanel('templates',false);
    stage.focus({preventScroll:true});
  }
}
$('surprise').addEventListener('click',randomize);
$('quick-random').addEventListener('click',randomize);

function initialPaint() {
  if (doc.layers.length || doc.transparent) return '#ffffff';
  const [r,g,b]=doc.background.slice(1).match(/../g).map((channel)=>parseInt(channel,16));
  return r*.2126+g*.7152+b*.0722>140 ? '#111111' : '#ffffff';
}
function generated(name,type,paint='#ffffff') {
  const layer=object(name,type,paint,50,50,34);
  if (generatorFields[type]) layer.generator=readFields({},generatorFields[type]);
  return normalizeLayer(layer);
}
function addSymbol(layer) {
  if (replacingSource) {
    const target=doc.layers.find(({id})=>id===replacingSource);
    replacingSource=null;
    if (!target || target.locked || target.type!=='repeat') return;
    commit(()=>{
      if (target.name===target.source.name+' field') target.name=layer.name+' field';
      target.source=layer;
      target.colors=layer.colors.map((paint,i)=>target.colors[i] ?? paint);
    },{ids:[target.id]});
    showPanel('position');
    notify('Field source replaced.');
  } else if (newField) {
    newField=false;
    appendLayers([newRepeat(layer)]);
    showPanel('position');
  } else {
    appendLayers([layer]);
    if (mobile.matches) showPanel(activePanel,false);
  }
}
let libraryEntries=null;
let symbolLimit=80;
let symbolGeneration=0;
function catalogSymbolTile({id,name}) {
  const preview=new Image();
  preview.alt='';
  preview.loading='lazy';
  preview.decoding='async';
  const path=`./assets/symbols/${id}.svg`;
  const button=tile(name,'',async ()=>{
    if (button.hasAttribute('aria-busy')) return;
    button.setAttribute('aria-busy','true');
    const projectId=currentProject?.id;
    const fieldSource=replacingSource;
    const creatingField=newField;
    try {
      const response=await fetch(path);
      if (!response.ok) throw new Error('Unable to load symbol artwork.');
      const vector=readSvg(await response.text());
      if (currentProject?.id===projectId && replacingSource===fieldSource && newField===creatingField) {
        addSymbol({...importedVector(name,vector),size:34});
      }
    } catch {
      notify('This symbol could not be loaded. Try again.');
    } finally {
      button.removeAttribute('aria-busy');
    }
  },null);
  preview.src=path;
  button.querySelector('.sample').append(preview);
  return button;
}
async function renderSymbols() {
  const generation=++symbolGeneration;
  const query=$('symbol-search').value.trim().toLowerCase();
  const category=$('symbol-category').value;
  const status=$('symbols-status');
  const list=$('symbol-grid');
  if (!libraryEntries) {
    status.textContent='Loading symbols…';
    try {
      libraryEntries=(await symbolCatalog()).map((item)=>({...item,search:[item.name,item.category,item.keywords].join(' ').toLowerCase()}));
    } catch {
      if (generation===symbolGeneration) status.textContent='The symbol library could not load. Reopen Symbols to try again.';
      return;
    }
  }
  if (generation!==symbolGeneration) return;
  const terms=query.split(/\s+/).filter(Boolean);
  const matches=libraryEntries.filter((item)=>(category==='All'||item.category===category) && terms.every((term)=>item.search.includes(term)));
  list.replaceChildren(...matches.slice(0,symbolLimit).map(catalogSymbolTile));
  if (!matches.length) status.textContent='No matching symbols.';
  else status.textContent=matches.length===1?'1 symbol':matches.length+' symbols';
  $('more-symbols').hidden=symbolLimit>=matches.length;
}
$('symbol-search').addEventListener('input',()=>{symbolLimit=80;renderSymbols();});
$('symbol-category').addEventListener('change',()=>{symbolLimit=80;renderSymbols();});
$('more-symbols').addEventListener('click',()=>{symbolLimit+=80;renderSymbols();});
const nativePatterns=Object.keys(fields).filter((name)=>!patternPresets.some((preset)=>preset.name.toLowerCase()===name.toLowerCase()))
  .map((name)=>({name,category:'Basic fields',legacy:true}));
const allPatterns=[...patternPresets,...nativePatterns];
$('pattern-category').append(...[...new Set(allPatterns.map(({category})=>category))].map((name)=>new Option(name,name)));
function renderPatterns() {
  const query=$('pattern-search').value.trim().toLowerCase();
  const group=$('pattern-category').value;
  const matches=allPatterns.filter((item)=>(group==='All patterns'||item.category===group) &&
    (item.name+' '+item.category+' '+(item.pattern?.mode || '')).toLowerCase().includes(query));
  const list=$('field-grid');
  list.replaceChildren();
  for (const [i,item] of matches.entries()) {
    const make=()=>item.legacy?normalizeLayer(field(item.name)):normalizeLayer({...object(item.name,'pattern'),colors:item.colors,pattern:item.pattern});
    const preview={...blank(),background:'#003d8f',layers:[make()]};
    const stripes=item.name.match(/^(Horizontal|Vertical) (\d+) stripes$/);
    const caption=stripes ? stripes[2]+(stripes[1]==='Horizontal'?' bars':' pales') : item.name;
    list.append(tile(item.name,svg(preview,{prefix:'pattern-preview-'+i}),()=>{
      appendLayers([make()]);
      if (mobile.matches) showPanel('position');
    },caption));
  }
  $('pattern-status').textContent=matches.length?matches.length+' patterns':'No matching patterns.';
}
$('pattern-search').addEventListener('input',renderPatterns);
$('pattern-category').addEventListener('change',renderPatterns);
for (const [i,[name,value]] of Object.entries({...shapes,Star:'star',Crescent:'crescent',Sun:'sun',Cross:'cross',Polygon:'polygon'}).entries()) {
  const sample=generated(name,value);
  sample.size=65;
  const preview={...blank(),background:'#003d8f',layers:[sample]};
  $('shape-grid').append(tile(name,svg(preview,{prefix:'shape-preview-'+i}),()=>{
    appendLayers([generated(name,value,initialPaint())]);
    if (mobile.matches) showPanel('position');
  }));
}
$('add-pattern').addEventListener('click',()=>{
  appendLayers([normalizeLayer({...object('Pattern','pattern','#c8102e'),colors:['#c8102e','#ffffff','#003d8f'],pattern:{mode:'Horizontal',count:3}})]);
  showPanel('position');
});
$('new-star-field').addEventListener('click',()=>{
  appendLayers([newRepeat(generated('Star','star',initialPaint()),'Ring')]);
  showPanel('position');
});
$('new-element-field').addEventListener('click',()=>{
  newField=true;
  showPanel('symbols');
  notify('Choose a symbol to repeat.');
});
$('add-text').addEventListener('click',()=>{
  appendLayers([normalizeLayer({...object('Text','text',initialPaint()),text:'Your text'})]);
  showPanel('position');
  $('properties').querySelector('[data-property="text"]')?.select();
});

const imageInput=$('image-input');
$('add-image').addEventListener('click',()=>imageInput.click());
for (const button of document.querySelectorAll('[data-trigger-import]')) button.addEventListener('click',()=>imageInput.click());
imageInput.addEventListener('change',async()=>{
  const file=imageInput.files?.[0];
  imageInput.value='';
  if (!file) return;
  if (file.size>7_500_000) {notify('Choose a file under 7.5 MB.');return;}
  const version=stateVersion;
  try {
    const name=file.name.replace(/\.[^.]+$/,'').slice(0,60)||'Imported artwork';
    let layer;
    if (file.type==='image/svg+xml'||/\.svg$/i.test(file.name)) layer=importedVector(name,readSvg(await file.text()));
    else {
      if (!['image/png','image/jpeg','image/webp'].includes(file.type)) throw new Error('Choose SVG, PNG, JPG, or WebP.');
      const url=URL.createObjectURL(file);
      try {
        const image=new Image();
        image.src=url;
        await image.decode();
        const canvas=document.createElement('canvas');
        const scale=Math.min(1,1800/Math.max(image.naturalWidth,image.naturalHeight));
        canvas.width=Math.max(1,Math.round(image.naturalWidth*scale));
        canvas.height=Math.max(1,Math.round(image.naturalHeight*scale));
        canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);
        layer=normalizeLayer({...object(name,'image'),href:canvas.toDataURL(file.type,.92),aspect:image.naturalWidth/image.naturalHeight});
      } finally {URL.revokeObjectURL(url);}
    }
    if (version!==stateVersion) {notify('The flag changed while importing. Choose the file again.');return;}
    addSymbol(layer);
    notify(layer.type==='vector'?'Editable SVG imported.':'Image added.');
  } catch(error) {notify(error.message || 'This image could not be opened.');}
});

function paletteButton(fill,label) {
  const button=document.createElement('button');
  button.type='button';
  button.style.setProperty('--swatch',fill);
  button.title=fill;
  button.setAttribute('aria-label',label+' '+fill);
  button.addEventListener('click',()=>{
    if (unlocked().some((item)=>item.type!=='image'&&item.colors.length)) applyPaint(0,fill);
    else commit(()=>{doc.background=fill;doc.transparent=false;});
  });
  return button;
}
function renderDocumentColors() {
  const fills=doc.layers.flatMap((layer)=>[
    ...layer.colors,
    ...(layer.strokeWidth ? [layer.stroke] : []),
    ...(layer.gradient?.stops ?? []).map(({color:fill})=>fill),
  ]);
  if (!doc.transparent) fills.unshift(doc.background);
  $('document-colors').replaceChildren(...[...new Set(fills)].slice(0,32).map((fill)=>paletteButton(fill,'Use document color')));
}
function renderPalettes(active=$('palette-family').value || 'Standard') {
  const select=$('palette-family');
  select.replaceChildren(...Object.keys(palettes).map((name)=>new Option(name,name)));
  select.value=Object.hasOwn(palettes,active)?active:'Standard';
  $('palette-grid').replaceChildren(...palettes[select.value].map((fill)=>paletteButton(fill,'Use palette color')));
}
$('palette-family').addEventListener('change',({target})=>renderPalettes(target.value));
$('save-palette').addEventListener('click',()=>{
  const name=prompt('Name this palette',doc.title)?.trim().slice(0,45);
  if (!name) return;
  const title=Object.hasOwn(basePalettes,name)?name+' (custom)':name;
  const colors=[...new Set([doc.background,...doc.layers.flatMap(({colors:layerColors})=>layerColors)])].slice(0,24);
  palettes[title]=colors;
  const status=$('palette-status');
  status.textContent='Palette available for this session.';
  if (deviceStorage) {
    try {
      deviceStorage.setItem('glavier:palettes',JSON.stringify(Object.fromEntries(Object.entries(palettes).filter(([key])=>!Object.hasOwn(basePalettes,key)))));
      status.textContent='Palette saved in this browser.';
    } catch { /* The palette is still available for this session. */ }
  }
  renderPalettes(title);
});
function applyPalette(next,list) {
  const mapping=new Map();
  const recolor=(value)=>{
    if (!value) return value;
    if (!mapping.has(value)) mapping.set(value,list[mapping.size%list.length]);
    return mapping.get(value);
  };
  next.background=recolor(next.background);
  for (const layer of next.layers.filter((item)=>!item.locked)) {
    layer.colors=layer.colors.map(recolor);
    if (layer.strokeWidth) layer.stroke=recolor(layer.stroke);
    for (const stop of layer.gradient?.stops||[]) stop.color=recolor(stop.color);
  }
}
let paletteSelection;
$('apply-palette').addEventListener('click',()=>{
  paletteSelection=palettes[$('palette-family').value];
  if (!paletteSelection?.length) return;
  const preview=clone(doc);
  applyPalette(preview,paletteSelection);
  $('palette-preview').innerHTML=svg(preview,{prefix:'palette-sample'});
  $('palette-dialog').showModal();
});
$('confirm-palette').addEventListener('click',()=>{
  commit(()=>applyPalette(doc,paletteSelection));
  $('palette-dialog').close();
  $('palette-status').textContent='Palette applied. Undo to restore the prior colors.';
});
renderPalettes();

function activateProject(record) {
  currentProject=record;
  doc=normalize(record.doc);
  setActive(record.id);
  setSelection([]);
  history.length=0;
  future.length=0;
  stateVersion++;
  $('save-state').textContent='Saved in this browser';
  render();
  if (activePanel==='projects') renderProjects();
}
async function createProject(design=blank()) {
  finishPaint();
  if (!documentLibrary) { replace(design);return;}
  try {
    await queuedWrite.catch(()=>{});
    const record=makeProject(normalize(design));
    await writeProject(documentLibrary,record);
    activateProject(record);
  } catch {notify('Could not create a project. Save the current flag to a file.');}
}
function projectCard(record) {
  const card=document.createElement('article');
  const {doc:flag,deleted,id}=record;
  card.className='project-item'+(currentProject?.id===id?' active':'');
  const open=document.createElement('button');
  open.type='button';
  open.className='open-tile';
  open.setAttribute('aria-label',(deleted?'Restore ':'Open ')+flag.title);
  const preview=document.createElement('span');
  preview.className='thumb';
  try {
    // Keep the list responsive for projects with hundreds of paths or many photos.
    const base=flag.layers.findLastIndex((layer)=>layer.fit && !layer.hidden);
    const visible=flag.layers.filter((layer,index)=>index>=base && !layer.hidden);
    const lightweight={...flag,layers:visible.filter((layer)=>layer.fit || layer.type!=='image'&&layer.type!=='vector').slice(0,32)};
    preview.innerHTML=svg(normalize(lightweight),{prefix:'project-'+id});
    if (flag.layers.length && !lightweight.layers.length) {
      preview.style.background=flag.background;
      preview.innerHTML=glyph('flag');
    }
  } catch {preview.innerHTML=glyph('flag');}
  const title=document.createElement('span');
  title.textContent=flag.title;
  open.append(preview,title);
  open.addEventListener('click',async()=>{
    try {
      await queuedWrite.catch(()=>{});
      if (deleted) {
        const recovered={...record,deleted:false,updated:Date.now()};
        await writeProject(documentLibrary,recovered);
        activateProject(recovered);
        notify('Project restored.');
      } else {
        const fresh=(await projectList(documentLibrary)).find((entry)=>entry.id===id&&!entry.deleted);
        if (fresh) activateProject(fresh);
      }
    } catch(error) { notify(error.message || 'This project could not be opened.'); }
  });
  card.append(open);
  if (deleted) return card;
  const actions=document.createElement('button');
  actions.type='button';
  actions.className='icon-button';
  actions.innerHTML=glyph('dots');
  actions.setAttribute('aria-label','Actions for '+flag.title);
  const menu=document.createElement('div');
  menu.className='project-actions panel-button-row';
  menu.hidden=true;
  menu.innerHTML='<button type="button" class="button" data-project-command="rename">Rename</button><button type="button" class="button" data-project-command="duplicate">Duplicate</button><button type="button" class="button" data-project-command="delete">Delete</button>';
  actions.setAttribute('aria-expanded','false');
  actions.addEventListener('click',()=>{menu.hidden=!menu.hidden;actions.setAttribute('aria-expanded',String(!menu.hidden));});
  menu.addEventListener('click',async(event)=>{
    const command=event.target.closest('[data-project-command]')?.dataset.projectCommand;
    if (!command) return;
    try {
      await queuedWrite.catch(()=>{});
      const latest=(await projectList(documentLibrary)).find((item)=>item.id===id&&!item.deleted);
      if (!latest) return;
      if (command==='duplicate') await createProject({...latest.doc,title:(latest.doc.title+' copy').slice(0,60)});
      if (command==='rename') {
        const name=prompt('Rename project',latest.doc.title)?.trim().slice(0,60);
        if (!name) return;
        if (currentProject?.id===id) commit(()=>{doc.title=name;});
        else await writeProject(documentLibrary,{...latest,doc:{...latest.doc,title:name},updated:Date.now()});
      }
      if (command==='delete') {
        await writeProject(documentLibrary,{...latest,deleted:true,updated:Date.now()});
        if (currentProject?.id===id) {
          const available=(await projectList(documentLibrary)).filter((p)=>!p.deleted).sort((a,b)=>b.updated-a.updated);
          if (available.length) activateProject(available[0]);
          else await createProject();
        }
        notify('Project moved to Recently deleted.');
      }
      renderProjects();
    } catch(error) {notify(error.message || 'The project could not be updated.');}
  });
  card.append(actions,menu);
  return card;
}
let projectView=0;
async function renderProjects() {
  const generation=++projectView;
  const status=$('projects-status');
  if (!documentLibrary) {
    status.textContent=temporarySession ? 'This is a temporary session. Use Save project to download an editable copy.' : 'Local projects are unavailable. Use Save project to download a file.';
    return;
  }
  try {
    await queuedWrite.catch(()=>{});
    const records=(await projectList(documentLibrary)).sort((a,b)=>b.updated-a.updated);
    if (generation!==projectView) return;
    const active=records.filter((record)=>!record.deleted);
    const archived=records.filter((record)=>record.deleted);
    status.textContent=active.length===1?'1 local project':active.length+' local projects';
    $('projects-list').replaceChildren(...active.map(projectCard));
    $('trash-list').replaceChildren(...archived.map(projectCard));
    $('project-trash').hidden=!archived.length;
  } catch {status.textContent='The project list could not be loaded.';}
}
$('new-project').addEventListener('click',()=>createProject());
$('new').addEventListener('click',()=>createProject());
$('save-project').addEventListener('click',()=>{
  finishPaint();
  downloadBlob(new Blob([JSON.stringify({version:2,document:doc},null,2)],{type:'application/json'}),fileStem(doc.title)+'.glavier.json');
});
$('open-project').addEventListener('click',()=>$('project-input').click());
$('project-input').addEventListener('change',async({target})=>{
  const file=target.files?.[0];
  target.value='';
  if (!file) return;
  try {
    if (file.size>120_000_000) throw new Error('Choose a project file under 120 MB.');
    const raw=JSON.parse(await file.text());
    if (![1,2].includes(raw?.version)) throw new Error('Choose a supported Glavier or legacy project file.');
    await createProject(normalize(raw.document));
    notify('Project opened.');
  } catch(error) {notify(error instanceof SyntaxError?'This file is not valid JSON.':error.message);}
});
for (const button of document.querySelectorAll('[data-close]')) button.addEventListener('click',()=>$(button.dataset.close).close());
setupExport(()=>doc,notify);
installColorPicker({recent:()=>colorsRecent,preview:(target,paint)=>{
  const layer=target.closest('#color-selection, #properties, #toolbar-colors') ? {...target.dataset} : null;
  colorPreview=paint?{id:target.id,isGrid:target.dataset.grid==='color',layer,paint}:null;
  draw();
}});
syncColorButtons(document);
showPanel(activePanel,!mobile.matches);
if (temporarySession) {
  document.querySelector('.brand').href='?storage=off';
  $('save-state').textContent=temporaryStatus;
  $('save-state').title=temporaryStatus;
  render();
} else {
  editor.inert=true;
  $('save-state').textContent='Opening project…';
  try {
    documentLibrary=await openLibrary();
    const project=await restoreProject(documentLibrary,doc);
    activateProject(project);
  } catch {
    $('save-state').textContent='Use Save project to keep changes';
    render();
  } finally { editor.inert=false; }
}
