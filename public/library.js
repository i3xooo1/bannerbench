import {normalizeLayer, object} from './flags.js';
import {readSvg, vectorColors} from './vector.js';

async function loadCatalog(path) {
  const response = await fetch(path);
  if (!response.ok) throw new Error('The local catalog could not be loaded.');
  return response.json();
}

let flagsRequest;
let symbolsRequest;
export const flagCatalog = () => flagsRequest ??= loadCatalog('./assets/flag-catalog.json').catch((error) => { flagsRequest = null; throw error; });
export const symbolCatalog = () => symbolsRequest ??= loadCatalog('./assets/symbol-catalog.json').catch((error) => { symbolsRequest = null; throw error; });
export function importedVector(name,vector) {
  return normalizeLayer({...object(name,'vector',undefined,50,50,58),colors:vectorColors(vector),vector});
}

const SVG_NS='http://www.w3.org/2000/svg';
const XLINK_NS='http://www.w3.org/1999/xlink';
const supportNodes=new Set(['defs','style','clipPath','mask','pattern','linearGradient','radialGradient','filter','marker','symbol','title','desc','metadata']);
let templateLayoutRequest;

function templateLayouts() {
  return templateLayoutRequest ??= loadCatalog('./assets/template-layouts.json').catch(()=>{
    templateLayoutRequest=null;
    return {};
  });
}

function byId(root) {
  return new Map([...root.querySelectorAll('[id]')].map((node)=>[node.id,node]));
}

function fragment(root,paths,box) {
  const target=root.cloneNode(false);
  const wanted=new Set(paths);
  const ancestors=new Set(paths.flatMap((path)=>{
    const parts=path.split('.');
    return parts.slice(0,-1).map((_,i)=>parts.slice(0,i+1).join('.'));
  }));
  function cloneBranch(node,path) {
    if (wanted.has(path) || supportNodes.has(node.localName)) return node.cloneNode(true);
    if (!ancestors.has(path)) return null;
    const copy=node.cloneNode(false);
    [...node.children].forEach((child,i)=>{
      const children=cloneBranch(child,path+'.'+i);
      if (children) copy.append(children);
    });
    return copy;
  }
  [...root.children].forEach((node,i)=>{
    const copy=cloneBranch(node,String(i));
    if (copy) target.append(copy);
  });
  const sources=byId(root);
  const present=byId(target);
  const defs=root.ownerDocument.createElementNS(SVG_NS,'defs');
  const nodes=[target,...target.querySelectorAll('*')];
  for (let i=0;i<nodes.length;i++) {
    const node=nodes[i];
    const href=node.getAttributeNS(XLINK_NS,'href') || node.getAttribute('href') || '';
    const refs=href.startsWith('#') ? [href.slice(1)] : [];
    for (const attribute of node.attributes) {
      for (const match of attribute.value.matchAll(/url\(\s*['"]?#([^'")\s]+)['"]?\s*\)/g)) refs.push(match[1]);
    }
    for (const id of refs) {
      if (present.has(id) || !sources.has(id)) continue;
      const copy=sources.get(id).cloneNode(true);
      defs.append(copy);
      present.set(id,copy);
      for (const [childId,child] of byId(copy)) present.set(childId,child);
      nodes.push(copy,...copy.querySelectorAll('*'));
    }
  }
  if (defs.children.length) target.prepend(defs);
  target.setAttribute('viewBox',box.join(' '));
  target.setAttribute('width',String(box[2]));
  target.setAttribute('height',String(box[3]));
  return new XMLSerializer().serializeToString(target);
}

async function loadArtwork(name,data,dimensions,quality=1400) {
  try {
    return importedVector(name,readSvg(data));
  } catch {
    const url=URL.createObjectURL(new Blob([data],{type:'image/svg+xml'}));
    try {
      const image=new Image();
      image.src=url;
      await image.decode();
      const [w,h]=dimensions;
      const canvas=document.createElement('canvas');
      const scale=quality/Math.max(w,h);
      canvas.width=Math.max(1,Math.round(w*scale));
      canvas.height=Math.max(1,Math.round(h*scale));
      canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);
      return normalizeLayer({...object(name,'image'),href:canvas.toDataURL(),aspect:w/h});
    } finally {URL.revokeObjectURL(url);}
  }
}

function placeEmblem(art,box,flag,target,stretch) {
  const [vx,vy,vw,vh]=flag;
  const [x,y,w,h]=box;
  const [tw,th]=target;
  const width=stretch?tw:Math.min(tw,th*vw/vh);
  const height=stretch?th:width*vh/vw;
  const pixelWidth=w*width/vw;
  const pixelHeight=h*height/vh;
  const max=Math.max(pixelWidth,pixelHeight);
  const intrinsic=Math.max(w,h);
  return normalizeLayer({...art,
    x:(tw/2+((x+w/2-vx)/vw-.5)*width)*100/tw,
    y:(th/2+((y+h/2-vy)/vh-.5)*height)*100/th,
    size:max*100/Math.min(tw,th),
    stretchX:pixelWidth*intrinsic/(w*max),
    stretchY:pixelHeight*intrinsic/(h*max),
  });
}

export async function artFor(entry,target,mode) {
  const [manifest,response]=await Promise.all([templateLayouts(),fetch(entry.path)]);
  if (!response.ok) throw new Error('This flag could not be loaded.');
  const data=await response.text();
  const layout=manifest[entry.path];
  const stretch=mode!=='overlay';
  const fit=stretch?'stretch':'cover';
  if (layout) {
    const root=new DOMParser().parseFromString(data.replace(/<!DOCTYPE[^>]*(?:\[[\s\S]*?\]\s*)?>/ig,''),'image/svg+xml').documentElement;
    if (root.localName==='svg') {
      try {
        const pieces=await Promise.all(layout.layers.map(async ({paths,box,name})=>{
          const frame=box || layout.box;
          const isolated=fragment(root,paths,frame);
          const art=await loadArtwork(name,isolated,frame.slice(2),box?1200:1600);
          return box?placeEmblem(art,box,layout.box,target,stretch):{...art,fit};
        }));
        return {layers:pieces,emblems:layout.layers.filter((item)=>item.box).length};
      } catch {
        // Preserve the whole design if an unusual source cannot be split reliably.
      }
    }
  }
  return {layers:[{...await loadArtwork(entry.title,data,entry.ratio,1600),fit}],emblems:0};
}
