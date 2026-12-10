import {countModes, patterns, stripeModes} from './patterns.js';
import {colorButton} from './color-picker.js';
import {fonts, generatorFields, layouts, repeatFields} from './artwork.js';
import {baseSize, canRepeat, dimensions, escapes, isField, metrics} from './flags.js';

export function numberInput(key,label,value,min,max,step=1,scope='property') {
  return `<label>${label}<input type="number" data-${scope}="${key}" value="${value}" min="${min}" max="${max}" step="${step}"></label>`;
}
export function selectInput(key,label,choices,value,scope='property') {
  return `<label>${label}<select data-${scope}="${key}">${choices.map((item) => {
    const [code,name] = Array.isArray(item) ? item : [item,item];
    return `<option value="${escapes(code)}"${code===value ? ' selected' : ''}>${escapes(name)}</option>`;
  }).join('')}</select></label>`;
}
export function checkInput(key,label,value,scope='property') {
  return `<label class="check"><input type="checkbox" data-${scope}="${key}"${value ? ' checked' : ''}>${label}</label>`;
}
const buttons = (actions) => `<div class="panel-button-row">${actions.map(([id,label])=>`<button type="button" class="button" data-command="${id}">${label}</button>`).join('')}</div>`;
const heading = (name,body) => `<div class="control-block"><h3>${name}</h3>${body}</div>`;
const group = (name,body) => `<details class="control-block" open><summary>${name}</summary>${body}</details>`;
const paired = (elements) => `<div class="pair">${elements.join('')}</div>`;

function painting(layer) {
  return layer.colors.map((fill,i) => {
    const name = layer.colors.length === 1 ? 'Fill' : 'Color '+(i+1);
    return `<div class="property-paint"><span>${name}</span>${colorButton(fill,name+' picker','data-paint="'+i+'"')}<input type="text" aria-label="${name} HEX or RGB" value="${fill}" data-exact="${i}" spellcheck="false"></div>`;
  }).join('');
}

export function colorPanel(layer, many, swatches) {
  if (!layer || layer.type === 'image') return '';
  const recent = swatches.length ? `<div class="palette-grid" aria-label="Recent colors">${swatches.map((swatch)=>`<button type="button" data-recent="${swatch}" title="${swatch}" aria-label="Use recent color ${swatch}"></button>`).join('')}</div>` : '';
  return heading(many ? 'Apply to selection' : 'Selected layer',
    painting(layer) + (!['vector','stroke'].includes(layer.type) ? gradientPanel(layer) : '') + recent +
    `<div class="pair spaced"><label>Find color<input id="replace-color-from" value="${layer.colors[0] || '#ffffff'}" type="text"></label><label>Replace with<input id="replace-color-to" value="#ffffff" type="text"></label></div>` +
    buttons([['replace-color','Replace matching color']]));
}
function gradientPanel(layer) {
  const gradient = layer.gradient;
  const select = selectInput('gradient-type','Paint',[['solid','Solid'],['linear','Linear gradient'],['radial','Radial gradient']],gradient?.type || 'solid');
  if (!gradient) return select;
  const rows = gradient.stops.map(({color,offset},i)=>`<div class="stop-row">${colorButton(color,'Stop '+(i+1)+' color','data-stop-color="'+i+'"')}${numberInput(i,'Position (%)',offset,0,100,1,'stop-position')}<button class="icon-button" type="button" data-remove-stop="${i}" aria-label="Delete stop ${i+1}" ${gradient.stops.length <= 2 ? 'disabled' : ''}>×</button></div>`).join('');
  return select+(gradient.type==='linear' ? numberInput('gradient-angle','Angle (°)',gradient.angle,0,360) : '')+rows+
    buttons([['add-stop','Add gradient stop']]);
}
function layoutPanel(layout,source) {
  const circular = ['Ring','Concentric'].includes(layout.layout);
  const keys = circular ? ['count','radius','angle',...(layout.layout==='Concentric' ? ['rings','ringGap'] : [])] :
    [...(layout.layout==='Row' ? [] : ['rows']),...(layout.layout==='Column' ? [] : ['columns']),...(layout.layout==='Column' ? [] : ['gapX','curve']),...(layout.layout==='Row' ? [] : ['gapY'])];
  keys.push('width','height','size','rotation');
  const controls = keys.map((key) => {
    const [label,min,max,initial,step] = repeatFields[key];
    return numberInput(key,label,layout[key] ?? initial,min,max,step,'layout');
  });
  const presets = buttons([['grid-preset','3 × 3 grid'],['stagger-preset','Staggered grid'],['ring-preset','12-symbol ring']]);
  return group('Field layout',`<p class="panel-note">Repeats ${escapes(source.name)}</p>`+
    selectInput('layout','Distribution',layouts,layout.layout,'layout')+paired(controls)+
    checkInput('follow','Rotate copies with the layout',layout.follow,'layout')+presets+
    buttons([['change-source','Replace source symbol'],['split-repeat','Convert to individual layers']]));
}
function patternPanel(layer) {
  const {mode,count,angle,width,offset,inset,weights,vertical,reverse,base} = layer.pattern;
  const stripes = stripeModes.includes(mode);
  const showDirection=['Bend','Double bend','Sunburst','Pinwheel','Gyronny'].includes(mode);
  const canFlip=['Horizontal chevron','Bend','Double bend','Waves','Fimbriated waves','Sunburst','Checkerboard','Lozenges'].includes(mode);
  const canRotate=['Checkerboard','Lozenges','Serrated edge','Scalloped edge','Indented border','Sunburst'].includes(mode);
  const fillable=['Border','Diamond','Chevron','Canton'].includes(mode);
  return group('Pattern Maker',selectInput('mode','Layout',patterns,mode,'pattern')+
    (stripes ? paired([numberInput('count','Stripes',count,1,32,1,'pattern'),...(mode==='Diagonal' ? [numberInput('angle','Angle (°)',angle,-180,180,1,'pattern')] : [])]) : '')+
    (stripes && count>1 ? paired(weights.map((value,i)=>numberInput(i,'Stripe '+(i+1)+' weight',value,1,100,1,'weight'))) : '')+
    (!stripes && mode!=='Solid' ? paired([numberInput('width', mode==='Border' ? 'Border width (%)' : 'Width (%)',width,1,95,1,'pattern'),numberInput(mode==='Border' ? 'inset' : 'offset',mode==='Border' ? 'Inset (%)' : 'Offset (%)',mode==='Border' ? inset : offset,mode==='Border' ? 0 : 1,mode==='Border' ? 45 : 99,1,'pattern'),...(countModes.includes(mode)?[numberInput('count','Repeats',count,2,32,1,'pattern')]:[]),...(showDirection?[numberInput('angle','Angle (°)',angle,-180,180,1,'pattern')]:[])]) : '')+
    (canFlip?checkInput('reverse','Alternate or reverse layout',reverse,'pattern'):'')+
    (canRotate?checkInput('vertical','Alternate orientation',vertical,'pattern'):'')+
    (fillable?checkInput('base','Include background color',base,'pattern'):''));
}
function generatorPanel(layer) {
  const fields = generatorFields[layer.type];
  if (!fields) return '';
  const config = layer.generator || {};
  const inputs=Object.entries(fields).map(([key,[label,min,max,fallback,step]]) => numberInput(key,label,config[key] ?? fallback,min,max,step,'generator'));
  if (layer.type==='sun') {
    inputs.push(selectInput('rayShape','Ray shape',['Triangle','Rectangle','Round'],config.rayShape || 'Triangle','generator'),
      checkInput('sunrise','Top half only',config.sunrise,'generator'),checkInput('alternate','Alternate ray lengths',config.alternate,'generator'));
  }
  return group('Symbol geometry',paired(inputs));
}
function textPanel(layer) {
  if (layer.type !== 'text') return '';
  const text = `<label>Text<input maxlength="160" data-property="text" value="${escapes(layer.text)}"></label>`;
  const font = selectInput('font','Font',fonts,layer.font);
  const form = selectInput('textStyle','Text path',[['straight','Straight'],['arched','Curved'],['ring','Ring']],layer.textStyle);
  const details = [numberInput('fontSize','Font size',layer.fontSize,4,100),numberInput('letterSpacing','Letter spacing',layer.letterSpacing,-4,18,.1),selectInput('align','Alignment',[['start','Left'],['middle','Center'],['end','Right']],layer.align)];
  if (layer.textStyle === 'arched') details.push(numberInput('textCurve','Curve',layer.textCurve,-100,100));
  if (layer.textStyle === 'ring') details.push(numberInput('textRadius','Radius',layer.textRadius,6,110));
  if (layer.textStyle !== 'straight') details.push(numberInput('textOffset','Path offset (%)',layer.textOffset,0,100),checkInput('reverse','Reverse path direction',layer.reverse));
  details.push(checkInput('bold','Bold',layer.bold));
  return group('Text',text+font+form+paired(details));
}
export function propertiesMarkup(doc,layer,selection,alignTo) {
  if (!layer) return '<p class="empty">Select a layer to edit it.</p>';
  const [w,h] = dimensions(doc);
  const m = metrics(layer,w,h);
  const round = (x) => Math.round(x*100)/100;
  const controls = [
    numberInput('x','X (%)',round(layer.x),-200,300,.1),numberInput('y','Y (%)',round(layer.y),-200,300,.1),
    numberInput('pixel-x','X (px)',round(m.x),-10000,10000,.1),numberInput('pixel-y','Y (px)',round(m.y),-10000,10000,.1),
    numberInput('pixel-width','Width (px)',round(m.width),.1,10000,.1),numberInput('pixel-height','Height (px)',round(m.height),.1,10000,.1),
    numberInput('rotation','Rotation (°)',round(layer.rotation),-360,360,.1),
  ];
  const canTransform = !isField(layer) && !layer.fit;
  const precision = group('Precision', (canTransform ? paired(controls) + checkInput('lockRatio','Lock aspect ratio',layer.lockRatio!==false) : '') +
    numberInput('opacity','Opacity (%)',layer.opacity,0,100,1));
  const arrange = heading('Arrange',
    selectInput('target','Align to',[['selection','Selection'],['canvas','Flag']],selection.length > 1 ? alignTo : 'canvas','alignment')+
    buttons([['left','Left'],['center-x','Center'],['right','Right'],['top','Top'],['center-y','Middle'],['bottom','Bottom']])+
    buttons([['distribute-x','Space horizontally'],['distribute-y','Space vertically']])+
    buttons([['front','Bring to front'],['back','Send to back'],['group','Group'],['ungroup','Ungroup']]));
  const style = layer.type === 'image' ? '' : group('Color and outline',
    painting(layer)+(!['vector','stroke','image'].includes(layer.type) ? gradientPanel(layer) : '')+
    (!isField(layer) && !['vector','image','stroke'].includes(layer.type) ? paired([
      numberInput('strokeWidth','Outline width',layer.strokeWidth ?? 0,0,25,.1),
      `<div class="swatch-row">Outline color ${colorButton(layer.stroke || '#191d26','Outline color','data-property="stroke"')}</div>`,
    ]) : ''));
  const layout = layer.type==='repeat' ? layoutPanel(layer.layout,layer.source) : '';
  const pattern = layer.type==='pattern' ? patternPanel(layer) : '';
  const layerOptions = buttons([['duplicate','Duplicate'],['delete','Delete'],['toggle-lock',layer.locked ? 'Unlock' : 'Lock'],['hide',layer.hidden ? 'Show' : 'Hide']]);
  const repeat = canRepeat(layer) ? buttons([['repeat','Make a symbol field']]) : '';
  return `<fieldset class="control-block" ${layer.locked ? 'disabled' : ''}><legend>${selection.length > 1 ? selection.length+' selected' : 'Edit layer'}</legend><label>Layer name<input data-property="name" maxlength="60" value="${escapes(layer.name)}"></label>${layer.locked ? '' : layout+pattern+textPanel(layer)+generatorPanel(layer)+style+precision+repeat+arrange}</fieldset>${layerOptions}`;
}

export function dimensionEdit(layer,key,next,doc) {
  const [w,h] = dimensions(doc);
  const m = metrics(layer,w,h);
  const axis = key === 'pixel-width' ? 'width' : 'height';
  const other = axis === 'width' ? 'height' : 'width';
  if (layer.type === 'repeat') {
    const ratio = next/(m[axis] || 1);
    layer.layout[axis] = Math.min(200,Math.max(1,layer.layout[axis]*ratio));
    if (layer.lockRatio) layer.layout[other] = Math.min(200,Math.max(1,layer.layout[other]*ratio));
    return;
  }
  const aspect = baseSize(layer);
  const field = axis === 'width' ? 'stretchX' : 'stretchY';
  const opposite = axis === 'width' ? 'stretchY' : 'stretchX';
  const original = (layer[field] ?? 1);
  layer[field] = Math.max(.02,Math.min(50,next / (aspect[axis === 'width' ? 0 : 1]*Math.min(w,h)*layer.size/10000)));
  if (layer.lockRatio) layer[opposite] = Math.max(.02,Math.min(50,(layer[opposite] ?? 1)*layer[field]/original));
}
