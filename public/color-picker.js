import {parsePaint} from './vector.js';

export const standardColors = ['#ffffff','#808080','#000000','#d50000','#f06400','#ffd000','#008b3d','#008080','#00a8c6','#0050d0','#102752','#702cad'];
const clamp=(value,min=0,max=1)=>Math.max(min,Math.min(max,value));
const rgbOf=(paint)=>paint.slice(1).match(/../g).map((part)=>parseInt(part,16));
const toHex=(channels)=>'#'+channels.map((value)=>Math.round(value).toString(16).padStart(2,'0')).join('');
function hsvOf(paint,previous=0) {
  const [r,g,b]=rgbOf(paint).map((channel)=>channel/255);
  const hi=Math.max(r,g,b), low=Math.min(r,g,b), d=hi-low;
  const raw=d===0 ? previous/60 : hi===r ? (g-b)/d : hi===g ? (b-r)/d+2 : (r-g)/d+4;
  return {h:(raw*60+360)%360,s:hi ? d/hi : 0,v:hi};
}
function hexOf({h,s,v}) {
  const c=v*s,x=c*(1-Math.abs(h/60%2-1)),m=v-c;
  return toHex(([ [c,x,0],[x,c,0],[0,c,x],[0,x,c],[x,0,c],[c,0,x] ][Math.floor(h/60)%6]).map((n)=>(n+m)*255));
}
export function colorButton(value,label,attributes='') {
  return `<button type="button" class="color-chip" data-color-picker value="${value}" aria-label="${label}" aria-haspopup="dialog" ${attributes}></button>`;
}
export function syncColorButtons(root) {
  for (const button of root.querySelectorAll('[data-color-picker]')) {
    button.style.setProperty('--color-chip',button.value);
    button.title=(button.getAttribute('aria-label') || 'Color')+' '+button.value;
  }
}
export function installColorPicker({recent=()=>[],preview=()=>{}}={}) {
  const dialog=document.createElement('dialog');
  dialog.className='app-color-picker';
  dialog.setAttribute('aria-labelledby','color-picker-title');
  dialog.innerHTML=`<div class="picker-head"><h2 id="color-picker-title">Color</h2><button class="picker-close icon-button" type="button" aria-label="Close color picker">×</button></div>
  <div class="picker-content">
    <div class="picker-plane" tabindex="0" role="group" aria-label="Saturation and brightness. Use the arrow keys to adjust." aria-describedby="picker-coordinates"><span class="picker-marker"></span></div>
    <span id="picker-coordinates" class="sr-only"></span>
    <label class="picker-hue">Hue <input type="range" min="0" max="359" value="0" aria-label="Hue"></label>
    <div class="picker-values">
      <span class="picker-current" aria-hidden="true"></span><label>HEX<input type="text" maxlength="20" spellcheck="false" autocomplete="off"></label>
      <label>R<input type="number" min="0" max="255" aria-label="Red"></label><label>G<input type="number" min="0" max="255" aria-label="Green"></label><label>B<input type="number" min="0" max="255" aria-label="Blue"></label>
    </div>
    <div class="picker-swatches" aria-label="Quick colors"></div>
    <div class="picker-footer"><button type="button" class="button picker-cancel">Cancel</button><button type="button" class="button button--primary picker-apply">Apply color</button></div>
  </div>`;
  document.body.append(dialog);
  const plane=dialog.querySelector('.picker-plane');
  const marker=dialog.querySelector('.picker-marker');
  const hue=dialog.querySelector('.picker-hue input');
  const hex=dialog.querySelector('input[type="text"]');
  const rgb=[...dialog.querySelectorAll('input[type="number"]')];
  const current=dialog.querySelector('.picker-current');
  const swatches=dialog.querySelector('.picker-swatches');
  let anchor=null, original, paint, state, pointer=null;
  function render(editing=null) {
    plane.style.setProperty('--picker-hue','hsl('+state.h+' 100% 50%)');
    marker.style.left=state.s*100+'%';
    marker.style.top=(1-state.v)*100+'%';
    hue.value=Math.round(state.h)%360;
    if (editing!==hex) hex.value=paint.toUpperCase();
    rgbOf(paint).forEach((channel,i)=>{if(editing!==rgb[i]) rgb[i].value=channel;});
    current.style.backgroundColor=paint;
    dialog.querySelector('#picker-coordinates').textContent='Saturation '+Math.round(state.s*100)+'%, brightness '+Math.round(state.v*100)+'%';
  }
  function update(value,editing=null,newState=null) {
    paint=value;
    state=newState || hsvOf(paint,state.h);
    render(editing);
    anchor.value=paint;
    syncAnchor();
    preview(anchor,paint);
  }
  function syncAnchor() { if (anchor) anchor.style.setProperty('--color-chip',anchor.value); }
  function position() {
    if (!anchor) return;
    const box=anchor.getBoundingClientRect(), width=dialog.offsetWidth, height=dialog.offsetHeight;
    const left=box.right+9+width<innerWidth ? box.right+9 : clamp(box.left,10,innerWidth-width-10);
    const top=clamp(box.top-22,10,Math.max(10,innerHeight-height-10));
    dialog.style.left=left+'px';
    dialog.style.top=top+'px';
  }
  function open(button) {
    anchor=button;
    original=paint=parsePaint(button.value) || '#ffffff';
    state=hsvOf(paint);
    hex.removeAttribute('aria-invalid');
    dialog.querySelector('h2').textContent=button.getAttribute('aria-label')?.replace(/ picker$/,'') || 'Color';
    swatches.replaceChildren();
    for (const value of new Set([...standardColors,...recent()].slice(0,22))) {
      const chip=document.createElement('button');
      chip.type='button';
      chip.className='color-chip';
      chip.style.setProperty('--color-chip',value);
      chip.setAttribute('aria-label','Use '+value);
      chip.title=value;
      chip.addEventListener('click',()=>update(value));
      swatches.append(chip);
    }
    render();
    dialog.showModal();
    position();
    plane.focus();
  }
  function finish(apply) {
    if (!anchor) return;
    const target=anchor;
    if (apply) {
      const candidate=parsePaint(hex.value);
      if (!candidate || candidate==='none') {hex.setAttribute('aria-invalid','true');hex.focus();return;}
      paint=candidate;
    }
    preview(target,null);
    target.value=apply?paint:original;
    syncAnchor();
    anchor=null;
    pointer=null;
    dialog.close();
    if (apply && paint!==original) target.dispatchEvent(new Event('change',{bubbles:true}));
    if (target.isConnected) target.focus({preventScroll:true});
  }
  document.addEventListener('click',(event)=>{
    const button=event.target.closest('[data-color-picker]');
    if (button && !button.disabled) open(button);
  });
  function point(event) {
    const rect=plane.getBoundingClientRect();
    const next={...state,s:clamp((event.clientX-rect.left)/rect.width),v:1-clamp((event.clientY-rect.top)/rect.height)};
    update(hexOf(next),null,next);
  }
  plane.addEventListener('pointerdown',(event)=>{
    if (event.button!==0) return;
    pointer=event.pointerId;
    plane.setPointerCapture(pointer);
    point(event);
  });
  plane.addEventListener('pointermove',(event)=>{if (event.pointerId===pointer) point(event);});
  plane.addEventListener('lostpointercapture',()=>{pointer=null;});
  plane.addEventListener('keydown',(event)=>{
    const step=event.shiftKey ? .1 : .02;
    const moves={ArrowLeft:['s',-step],ArrowRight:['s',step],ArrowDown:['v',-step],ArrowUp:['v',step]};
    if (!Object.hasOwn(moves,event.key)) return;
    event.preventDefault();
    const [axis,amount]=moves[event.key], next={...state,[axis]:clamp(state[axis]+amount)};
    update(hexOf(next),null,next);
  });
  hue.addEventListener('input',()=>{
    const next={...state,h:Number(hue.value)};
    update(hexOf(next),null,next);
  });
  hex.addEventListener('input',()=>{
    const value=parsePaint(hex.value);
    if (value && value!=='none' && (/^#[0-9a-f]{6}$/i.test(hex.value)||hex.value.includes(','))) {hex.removeAttribute('aria-invalid');update(value,hex);}
  });
  rgb.forEach((input)=>input.addEventListener('input',()=>{
    if (rgb.some((channel)=>channel.value==='' || !channel.validity.valid)) return;
    update(toHex(rgb.map((channel)=>Number(channel.value))),input);
  }));
  dialog.querySelector('.picker-apply').addEventListener('click',()=>finish(true));
  for (const button of dialog.querySelectorAll('.picker-cancel,.picker-close')) button.addEventListener('click',()=>finish(false));
  dialog.addEventListener('cancel',(event)=>{event.preventDefault();finish(false);});
  dialog.addEventListener('click',(event)=>{if(event.target===dialog) finish(false);});
  dialog.addEventListener('keydown',(event)=>{
    if (event.key==='Enter' && (event.target===hex || rgb.includes(event.target))) {event.preventDefault();finish(true);}
  });
  window.addEventListener('resize',position);
}
