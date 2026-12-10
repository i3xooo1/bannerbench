import {normalizeLayer, object} from './flags.js';
import {readSvg, vectorColors} from './vector.js';

async function loadCatalog(path) {
  const response = await fetch(path);
  if (!response.ok) throw new Error('The local catalog could not be loaded.');
  return response.json();
}

let flagsRequest;
let regionsRequest;
export const flagCatalog = () => flagsRequest ??= loadCatalog('./assets/flag-catalog.json').catch((error) => { flagsRequest = null; throw error; });
export const regionCatalog = () => regionsRequest ??= loadCatalog('./assets/regions.json').catch((error) => { regionsRequest = null; throw error; });

const pathSet = {
  Animals: {
    Bird: 'M2 55Q22 60 34 42L21 25 49 36Q65 20 83 20L95 31 84 37Q82 65 56 73L58 85 47 78 38 87 32 74 11 76 22 65Z',
    Fish: 'M7 50 27 28 29 40Q66 18 94 50 66 82 29 60L27 72Z M76 48a3 3 0 1 0 6 0 3 3 0 1 0-6 0Z',
    Butterfly: 'M47 47Q8 5 6 38q0 23 28 22Q12 74 24 90q12 5 24-29L48 80h4V61q12 35 24 29 12-16-10-30 28 1 28-22Q92 5 53 47L50 37Z',
    Horse: 'M15 82 21 63 32 53 33 30 48 16 58 10 60 25 74 24 88 41 79 50 63 49 56 72 68 82Z',
    Whale: 'M4 42q25 15 45 4L61 19l10 14 19-6-8 20q12 5 14 16-3 14-38 15Q20 79 4 42Z',
  },
  Plants: {
    Oak: 'M47 94V64Q16 82 14 63 2 47 21 44C7 32 22 20 34 26 38 7 63 5 67 26c16-8 26 8 17 19 18 5 14 22 5 26-13 8-21 4-31-5v28Z',
    Rose: 'M49 12c14-14 31 2 23 18 26-4 30 23 9 32 13 21-12 36-28 21-17 20-42 5-30-15-24-6-20-32 4-34-6-17 8-28 22-22Zm1 27a12 12 0 1 0 0 24 12 12 0 0 0 0-24Z',
    Pine: 'M50 5 77 44H66L89 67H72L94 82H57v13H43V82H6l22-15H11l23-23H23Z',
    Wheat: 'M47 92V31L41 22 50 6l9 16-6 9v13L64 31l16-4-6 15-21 11v16l16-15 17-2-9 16-24 9v15Zm-4-38L22 42 16 27l16 4 11 12Zm0 23L19 68l-9-16 17 2 16 15Z',
  },
  Objects: {
    Anchor: 'M50 5a13 13 0 0 0-4 25v11H29v8h17v32c-10-1-20-7-24-15l8 2-13-17L7 69l8-3q8 26 35 30 27-4 35-30l8 3-10-18-13 17 8-2c-4 8-14 14-24 15V49h17v-8H54V30a13 13 0 0 0-4-25Zm0 7a6 6 0 1 1 0 12 6 6 0 0 1 0-12Z',
    Crown: 'M9 23 30 41 50 14 70 41 91 23 81 72H19ZM20 77H80v10H20Z',
    Tower: 'M15 12H29V28H42V12H58V28H71V12H85V43L75 52v40H25V52L15 43ZM44 61v22h12V61Z',
    Key: 'M36 15a21 21 0 1 0 0 42l20 27 10-7 7 8 12-9-7-8 8-7-27-31a21 21 0 0 0-23-15Zm0 10a11 11 0 1 1 0 22 11 11 0 0 1 0-22Z',
    Shield: 'M50 6 88 19v28c0 22-17 38-38 49C29 85 12 69 12 47V19ZM50 21 26 29v19c0 14 10 27 24 35Z',
    Globe: 'M50 5a45 45 0 1 0 0 90 45 45 0 0 0 0-90Zm-3 9v14H31q6-10 16-14Zm6 0q10 4 16 14H53Zm-27 21h21v11H13q3-6 13-11Zm27 0h21q9 5 13 11H53ZM13 53h34v12H26q-9-4-13-12Zm40 0h34q-4 8-13 12H53ZM31 72h16v14q-10-4-16-14Zm22 0h16q-6 10-16 14H53Z',
  },
};
export const originalSymbols = Object.entries(pathSet).flatMap(([category, group]) =>
  Object.entries(group).map(([name,d]) => ({name,category,d})));

export function outlineSymbol(name,d,paint='#f4e8d2') {
  return normalizeLayer({...object(name,'vector',paint),vector:{box:[0,0,100,100],
    parts:[{tag:'path',a:{d,'fill-rule':'evenodd'},fill:paint,stroke:'none'}]}});
}

export function importedVector(name,vector) {
  return normalizeLayer({...object(name,'vector',undefined,50,50,58),colors:vectorColors(vector),vector});
}

export async function artFor(entry) {
  const response = await fetch(entry.path);
  if (!response.ok) throw new Error('This flag could not be loaded.');
  const data = await response.text();
  let layer;
  try {
    layer = importedVector(entry.title,readSvg(data));
  } catch {
    const url = URL.createObjectURL(new Blob([data],{type:'image/svg+xml'}));
    try {
      const image = new Image();
      image.src = url;
      await image.decode();
      const [w,h] = entry.ratio;
      const canvas = document.createElement('canvas');
      const scale = 1600/Math.max(w,h);
      canvas.width = Math.max(1,Math.round(w*scale));
      canvas.height = Math.max(1,Math.round(h*scale));
      canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);
      layer = normalizeLayer({...object(entry.title,'image'),href:canvas.toDataURL(),aspect:w/h});
    } finally { URL.revokeObjectURL(url); }
  }
  return layer;
}
