import {dimensions,num,svg} from './flags.js';

const $=(id)=>document.getElementById(id);
export const fileStem=(title)=>title.normalize('NFKD').replace(/[^a-z0-9]+/gi,'-').replace(/^-|-$/g,'').toLowerCase() || 'flag';
export function downloadBlob(blob, name) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = name;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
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
export function setupExport(getDocument,notify) {
  const dialog=$('export-dialog');
  const format=$('format');
  const scale=$('scale');
  const width=$('export-width');
  const height=$('export-height');
  const transparent=$('export-transparent');
  const status=$('export-status');
  const print=document.createElement('div');
  print.id='print-output';
  document.body.append(print);

  function exportDocument(type) {
    const doc=getDocument();
    const clear=type==='PNG' ? transparent.checked : type==='SVG' ? doc.transparent : false;
    if (clear) return {...doc,transparent:true};
    if (doc.transparent) return {...doc,transparent:false,background:'#ffffff'};
    return doc;
  }
  function refresh(reset=false) {
    const doc=getDocument();
    const [w,h]=dimensions(doc);
    const vector=format.value==='SVG';
    scale.disabled=width.disabled=height.disabled=vector;
    transparent.disabled=format.value!=='PNG';
    if (reset || vector || !width.value || !height.value) {
      width.value=w*(vector?1:Number(scale.value));
      height.value=h*(vector?1:Number(scale.value));
    }
    $('export-size').textContent=vector ? 'Scalable vector · '+w+' × '+h+' view box' : width.value+' × '+height.value+' px';
    $('export-preview').innerHTML=svg(exportDocument(format.value),{prefix:'export-preview-svg'});
    $('share').hidden=typeof navigator.share!=='function' || typeof navigator.canShare!=='function';
  }
  $('open-export').addEventListener('click',()=>{
    status.textContent='';
    transparent.checked=getDocument().transparent;
    refresh(true);
    dialog.showModal();
  });
  format.addEventListener('change',()=>refresh(true));
  scale.addEventListener('change',()=>refresh(true));
  transparent.addEventListener('change',()=>refresh());
  for (const input of [width,height]) input.addEventListener('change',()=>{
    const [w,h]=dimensions(getDocument());
    input.value=Math.round(num(input.value,1,8000,input===width?w:h));
    if (input===width) height.value=Math.round(num(input.value*h/w,1,8000,h));
    else width.value=Math.round(num(input.value*w/h,1,8000,w));
    refresh();
  });
  async function download(share=false) {
    const button=share?$('share'):$('download');
    const type=format.value;
    const [w,h]=[Number(width.value),Number(height.value)];
    const file=fileStem(getDocument().title)+'.'+type.toLowerCase();
    status.textContent='Preparing file…';
    button.disabled=true;
    try {
      if (type!=='SVG' && (!Number.isInteger(w)||!Number.isInteger(h)||Math.min(w,h)<1||Math.max(w,h)>8000||w*h>32_000_000)) throw new Error('Choose dimensions up to 8000 pixels per side and 32 megapixels total.');
      const vector=new Blob([svg(exportDocument(type))],{type:'image/svg+xml;charset=utf-8'});
      let output=vector;
      if (type!=='SVG') {
        output=await raster(vector,w,h,type);
        if (type==='PDF') output=pdf(await output.arrayBuffer(),w,h);
      }
      if (share) {
        const files=[new File([output],file,{type:output.type})];
        if (!navigator.canShare({files})) throw new Error('File sharing is unavailable for this format on your device.');
        await navigator.share({files});
      } else downloadBlob(output,file);
      status.textContent=share?'Shared.':'Download ready.';
    } catch(error) {
      status.textContent=error.name==='AbortError'?'Share canceled.':error.message||'Export failed. Try another size or format.';
    } finally {button.disabled=false;}
  }
  $('download').addEventListener('click',()=>download());
  $('share').addEventListener('click',()=>download(true));
  $('print').addEventListener('click',()=>{
    try {
      print.innerHTML=svg(exportDocument('SVG'),{prefix:'print-svg'});
      window.print();
    } catch {notify('Print is unavailable in this browser.');}
  });
  window.addEventListener('afterprint',()=>print.replaceChildren());
}
