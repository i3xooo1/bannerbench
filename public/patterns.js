export const classicPatterns=['Horizontal','Vertical','Diagonal','Canton','Chevron','Cross','Nordic cross','Saltire','Quarters','Diamond','Border'];
export const advancedPatterns=['Solid','Fimbriated cross','Fimbriated saltire','Triangular quarters','Checkerboard','Lozenges','Pales and bars','Horizontal chevron','Vertical chevron','Y field','Bend','Double bend','Bordure and field','Corner triangles','Serrated edge','Scalloped edge','Waves','Fimbriated waves','Sunburst','Pinwheel','Gyronny','Trapezoids','Inset panel','Stepped bands','End stripes','Hoist stripes','Quartered cross','Cross and saltire','Pall','Indented border'];
export const patterns=[...classicPatterns,...advancedPatterns];
export const stripeModes=['Horizontal','Vertical','Diagonal'];
const multiPaint=new Set(['Fimbriated cross','Fimbriated saltire','Checkerboard','Lozenges','Pales and bars','Horizontal chevron','Vertical chevron','Y field','Bend','Double bend','Corner triangles','Fimbriated waves','Sunburst','Pinwheel','Gyronny','Trapezoids','Stepped bands','End stripes','Hoist stripes','Quartered cross','Cross and saltire','Pall']);
export const countModes=['Checkerboard','Lozenges','Serrated edge','Scalloped edge','Waves','Fimbriated waves','Sunburst','Pinwheel','Gyronny','Stepped bands','End stripes','Hoist stripes','Indented border'];
export function patternColorCount(mode,count) {
  if (stripeModes.includes(mode)) return count;
  if (mode==='Solid') return 1;
  if (mode==='Quarters'||mode==='Triangular quarters') return 4;
  return multiPaint.has(mode)?3:2;
}
const range=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
const p=(coords,fill)=>`<polygon points="${coords.map((pair)=>pair.join(',')).join(' ')}" fill="${fill}"/>`;
const rect=(x,y,w,h,fill)=>`<rect x="${x}" y="${y}" width="${Math.max(0,w)}" height="${Math.max(0,h)}" fill="${fill}"/>`;
const line=(d,fill,width)=>`<path d="${d}" fill="none" stroke="${fill}" stroke-width="${width}"/>`;
const area=(d,fill)=>`<path d="${d}" fill="${fill}"/>`;

export function advancedPattern(layer,w,h,outline) {
  const {mode,width,offset,inset,count,angle,reverse,vertical}=layer.pattern;
  const [a,b,c,d]=layer.colors;
  const short=Math.min(w,h), mid=w*offset/100, depth=short*width/100;
  const n=Math.max(2,count);
  const base=rect(0,0,w,h,a);
  const diagonals=`M0 0L${w} ${h}M${w} 0L0 ${h}`;
  const cross=(x,y,thick,fill)=>rect(x-thick/2,0,thick,h,fill)+rect(0,y-thick/2,w,thick,fill);
  if (mode==='Solid') return base;
  if (mode==='Fimbriated cross') return base+cross(mid,h/2,depth,b)+cross(mid,h/2,depth*.58,c);
  if (mode==='Fimbriated saltire') return base+line(diagonals,b,depth)+line(diagonals,c,depth*.53);
  if (mode==='Triangular quarters') return p([[0,0],[w,0],[mid,h/2]],a)+p([[w,0],[w,h],[mid,h/2]],b)+p([[w,h],[0,h],[mid,h/2]],c)+p([[0,h],[0,0],[mid,h/2]],d);
  if (mode==='Checkerboard') {
    const cols=Math.min(20,n), rows=vertical?cols:Math.max(2,Math.round(cols*h/w));
    return range(rows,(y)=>range(cols,(x)=>rect(x*w/cols,y*h/rows,w/cols+.08,h/rows+.08,[a,b,c][(x+y+(reverse&&x===y?1:0))%(reverse?3:2)])));
  }
  if (mode==='Lozenges') {
    const cols=Math.min(18,n), dw=w/cols, dh=dw*(vertical?1.4:.9), rows=Math.ceil(h/dh);
    return base+range(rows*2+1,(j)=>range(cols+2,(i)=>{
      const x=(i-1+j%2*.5)*dw,y=j*dh/2;
      return p([[x-dw/2,y],[x,y-dh/2],[x+dw/2,y],[x,y+dh/2]],reverse && (i+j)%3===0?c:b);
    }));
  }
  if (mode==='Pales and bars') return base+rect(0,h/2-depth/2,w,depth,b)+rect(mid-depth/2,0,depth,h,c);
  if (mode==='Horizontal chevron'||mode==='Vertical chevron') {
    const field=(ww,hh)=>rect(0,0,ww,hh,a)+p([[0,0],[ww*offset/100,hh/2],[0,hh]],b)+p([[0,hh*.2],[ww*offset*.67/100,hh/2],[0,hh*.8]],c);
    if (mode==='Vertical chevron') return `<g transform="translate(${w} 0) rotate(90)">${field(h,w)}</g>`;
    return reverse?`<g transform="translate(${w} 0) scale(-1 1)">${field(w,h)}</g>`:field(w,h);
  }
  if (mode==='Y field'||mode==='Pall') return base+line(`M0 0L${mid} ${h/2}H${w}M0 ${h}L${mid} ${h/2}`,b,depth)+line(`M0 0L${mid} ${h/2}H${w}M0 ${h}L${mid} ${h/2}`,c,depth*(mode==='Pall'?.45:.62));
  if (mode==='Bend'||mode==='Double bend') {
    const slope=(reverse?-1:1)*(angle===0?38:angle);
    const half=Math.hypot(w,h);
    const marks=mode==='Double bend'?rect(-half,-depth*1.55,half*2,depth,b)+rect(-half,depth*.55,half*2,depth,c):rect(-half,-depth/2,half*2,depth,b)+rect(-half,-depth*.11,half*2,depth*.22,c);
    return base+`<g transform="translate(${mid} ${h/2}) rotate(${slope})">${marks}</g>`;
  }
  if (mode==='Bordure and field'||mode==='Inset panel') {
    const t=Math.min(short*.46,depth);
    const inner=rect(t,t,w-2*t,h-2*t,b);
    return mode==='Inset panel'?base+inner:rect(0,0,w,h,b)+line(outline,a,t*2);
  }
  if (mode==='Corner triangles') {
    const dx=w*offset/100,dy=h*width/100;
    return base+p([[0,0],[dx,0],[0,dy]],b)+p([[w,h],[w-dx,h],[w,h-dy]],c);
  }
  if (mode==='Serrated edge'||mode==='Scalloped edge'||mode==='Indented border') {
    const draw=(ww,hh)=>{
      const edge=ww*offset/100, amp=Math.min(ww*.3,hh*width/100),step=hh/n;
      const waves=range(n,(i)=>mode==='Scalloped edge'?`Q${edge+amp} ${(i+.5)*step} ${edge} ${(i+1)*step}`:`L${edge+amp} ${(i+.5)*step}L${edge} ${(i+1)*step}`);
      return rect(0,0,ww,hh,a)+area(`M0 0H${edge}${waves}H0Z`,b);
    };
    return vertical?`<g transform="translate(${w} 0) rotate(90)">${draw(h,w)}</g>`:draw(w,h);
  }
  if (mode==='Waves'||mode==='Fimbriated waves') {
    const bands=Math.min(20,n), period=w*(reverse?.25:.5), amp=Math.min(h*.09,depth*.42);
    return base+range(bands-1,(i)=>{
      const y=(i+1)*h/bands;
      const wave=`M0 ${y}`+range(Math.ceil(w/period),(j)=>`q${period/4} ${-amp} ${period/2} 0t${period/2} 0`);
      return area(wave+`V${h}H0Z`,i%2?a:b)+(mode==='Fimbriated waves'?line(wave,c,Math.max(1,amp*.52)):'');
    });
  }
  if (mode==='Sunburst'||mode==='Pinwheel'||mode==='Gyronny') {
    const cx=mode==='Sunburst' ? (reverse?w*.25:mid) : mid;
    const cy=mode==='Sunburst' ? (vertical?h*.22:h*.7) : h/2;
    const radius=Math.hypot(w,h)*1.5, rays=mode==='Gyronny' ? Math.max(4,n) : n;
    const origin=angle*Math.PI/180;
    const at=(theta,k=1)=>[cx+radius*k*Math.cos(theta),cy+radius*k*Math.sin(theta)];
    const blades=range(rays,(i)=>{
      const start=origin+Math.PI*2*i/rays,end=start+Math.PI*2/rays*(mode==='Gyronny'?1.001:width/100);
      return p([[cx,cy],...(mode==='Pinwheel'?[at(start+.9,.25)]:[]),at(start),at(end)],i%2?b:c);
    });
    return base+blades;
  }
  if (mode==='Trapezoids') return base+p([[0,0],[mid,0],[w-mid,h],[0,h]],b)+p([[mid,0],[w,0],[w,h],[w-mid,h]],c);
  if (mode==='Stepped bands') return base+range(n,(i)=>rect(i*w/n,h*(1-(i+1)/n),w/n+.1,h,[b,c][i%2]));
  if (mode==='End stripes'||mode==='Hoist stripes') {
    const total=w*width/100, step=total/n,x=mode==='End stripes'?w-total:0;
    return base+range(n,(i)=>rect(x+i*step,0,step+.08,h,i%2?c:b));
  }
  if (mode==='Quartered cross') return base+rect(w/2,0,w/2,h/2,b)+rect(0,h/2,w/2,h/2,b)+cross(mid,h/2,depth,c);
  if (mode==='Cross and saltire') return base+line(diagonals,b,depth)+cross(mid,h/2,depth*.7,c);
  return '';
}

const blue='#173f88', gold='#f6c640', red='#b92736', cream='#fff7dc', green='#23764c', black='#202630', pale='#77a9d0';
const bands=[[blue,gold],[red,cream],[green,cream],[red,gold],[blue,cream],[red,gold,green],[blue,cream,red],[black,gold,red],[green,cream,blue],[pale,gold,blue]];
export const patternPresets=[];
function preset(name,category,mode,colors,settings={}) {
  patternPresets.push({name,category,colors,pattern:{mode,count:colors.length,base:true,...settings}});
}
for (const [axis,category] of [['Horizontal','Stripes'],['Vertical','Stripes']]) {
  const title=axis==='Horizontal'?'Horizontal':'Vertical';
  for (const [index,n] of [2,3,4,5,6,7,8,9,11,13,16,18].entries()) {
    const palette=bands[index%bands.length];
    preset(title+' '+n+' stripes',category,axis,palette,{count:n});
  }
  preset(title+' wide center',category,axis,[blue,gold,red],{weights:[1,3,1]});
  preset(title+' thin center',category,axis,[green,cream,blue],{weights:[4,1,4]});
  preset(title+' edge trim',category,axis,[cream,blue,gold,blue,cream],{weights:[1,4,1,4,1]});
  preset(title+' offset tricolor',category,axis,[red,cream,blue],{weights:[5,2,3]});
}
preset('Solid field','Blocks and borders','Solid',[blue]);
for (const [i,angle] of [-55,-45,-25,25,45,55].entries()) {
  preset('Diagonal '+(i+1), 'Diagonals','Diagonal',bands[i],{count:i%2?3:2,angle});
  preset('Diagonal fine stripes '+(i+1),'Diagonals','Diagonal',bands[i+3],{count:7+i,angle});
}
const set=(category,items)=>{
  for (const [name,mode,colors,settings={}] of items) preset(name,category,mode,colors,settings);
};
set('Crosses',[
  ['Centered cross','Cross',[gold,blue],{width:23}],['Nordic cross','Nordic cross',[cream,red],{width:18}],['Offset Nordic cross','Nordic cross',[gold,green],{offset:30,width:15}],
  ['Narrow cross','Cross',[cream,blue],{width:8}],['Broad cross','Cross',[green,gold],{width:38}],['Outlined cross','Fimbriated cross',[blue,cream,red],{width:27}],
  ['Outlined Nordic cross','Fimbriated cross',[red,cream,blue],{offset:34,width:28}],['Gold outlined cross','Fimbriated cross',[green,gold,black],{width:35}],
  ['Saltire','Saltire',[cream,blue],{width:20}],['Narrow saltire','Saltire',[red,cream],{width:10}],['Outlined saltire','Fimbriated saltire',[green,gold,red],{width:26}],
  ['Quartered cross','Quartered cross',[blue,red,cream],{width:18}],['Cross and saltire','Cross and saltire',[blue,cream,red],{width:23}],
  ['Diagonal quarters','Triangular quarters',[blue,gold,blue,gold],{offset:50}],['Four-way diagonals','Triangular quarters',[red,gold,green,blue],{offset:50}],
]);
set('Hoists and bends',[
  ['Hoist triangle','Chevron',[gold,blue],{offset:38}],['Deep hoist triangle','Chevron',[cream,blue],{offset:79}],
  ['Double hoist chevron','Horizontal chevron',[blue,cream,red],{offset:70}],['Narrow hoist chevron','Horizontal chevron',[gold,blue,cream],{offset:37}],
  ['Tall chevron','Vertical chevron',[gold,blue,red],{offset:74}],['Fly chevron','Horizontal chevron',[red,blue,gold],{offset:66,reverse:true}],
  ['Fimbriated Y','Y field',[red,cream,blue],{width:24,offset:45}],['Pall','Pall',[green,gold,black],{width:30,offset:44}],
  ['Diagonal sash','Bend',[blue,gold,red],{width:20,angle:32}],['Rising sash','Bend',[green,gold,cream],{width:17,angle:-31}],
  ['Double diagonal sash','Double bend',[blue,gold,red],{width:10,angle:38}],['Reversed double sash','Double bend',[gold,red,green],{width:11,angle:-44}],
  ['Hoist pinstripes','Hoist stripes',[blue,gold,cream],{width:20,count:6}],['Fly pinstripes','End stripes',[gold,blue,red],{width:24,count:8}],
]);
set('Blocks and borders',[
  ['Canton','Canton',[red,blue],{offset:44,width:48}],['Small canton','Canton',[gold,blue],{offset:29,width:35}],
  ['Quartered field','Quarters',[blue,gold,cream,red]],['Alternating quarters','Quarters',[gold,blue,blue,gold]],
  ['Diamond','Diamond',[gold,blue]],['Two pale crossbars','Pales and bars',[red,gold,blue],{width:18,offset:36}],
  ['Large checkerboard','Checkerboard',[red,cream,blue],{count:6}],['Small checkerboard','Checkerboard',[blue,gold,red],{count:13}],
  ['Three-color checkerboard','Checkerboard',[red,cream,blue],{count:8,reverse:true}],
  ['Bavarian diamonds','Lozenges',[cream,blue,gold],{count:7,vertical:true}],['Three-color lozenges','Lozenges',[blue,gold,red],{count:5,reverse:true}],
  ['Diagonal corners','Corner triangles',[blue,gold,green],{offset:45,width:37}],['Large diagonal corners','Corner triangles',[gold,blue,red],{offset:67,width:66}],
  ['Trapezoidal field','Trapezoids',[red,cream,green],{offset:36}],['Stepped diagonal bands','Stepped bands',[blue,gold,red],{count:9}],
  ['Border','Border',[gold,blue],{width:8}],['Inset border','Border',[cream,blue],{width:3,inset:10}],
  ['Bordure','Bordure and field',[red,gold],{width:17}],['Inset panel','Inset panel',[blue,gold],{width:15}],
]);
set('Waves and rays',[
  ['Serrated hoist','Serrated edge',[red,cream],{offset:34,count:5,width:19}],['Fine serrations','Serrated edge',[red,gold],{offset:29,count:11,width:17}],
  ['Serrated horizontal division','Serrated edge',[red,gold],{offset:47,count:12,width:17,vertical:true}],['Indented edge','Indented border',[gold,blue],{offset:92,count:12,width:14}],
  ['Scalloped hoist','Scalloped edge',[blue,cream],{offset:42,count:5,width:22}],['Scalloped division','Scalloped edge',[gold,blue],{offset:50,count:7,width:23,vertical:true}],
  ['Wave bands','Waves',[blue,cream],{count:8,width:12}],['Broad coastal waves','Waves',[blue,gold],{count:4,width:20}],
  ['Ripples','Waves',[red,cream],{count:12,width:9,reverse:true}],['Outlined waves','Fimbriated waves',[blue,cream,red],{count:7,width:16,reverse:true}],
  ['Rising sun rays','Sunburst',[blue,gold,cream],{count:16,width:58,offset:36}],['Hoist sun rays','Sunburst',[red,gold,cream],{count:13,width:54,reverse:true}],
  ['High sun rays','Sunburst',[blue,cream,gold],{count:19,width:52,vertical:true}],['Pinwheel','Pinwheel',[blue,gold,cream],{count:8,width:56,angle:18}],
  ['Two-tone gyronny','Gyronny',[blue,gold,blue],{count:8,width:98,angle:24}],['Three-tone gyronny','Gyronny',[black,gold,red],{count:12,width:96,angle:18}],
]);
