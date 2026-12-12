const portrait=document.querySelector('#cover-art');
const cover=document.querySelector('#cover');
const canvas=document.querySelector('#gaze');
const ctx=canvas.getContext('2d');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const eyes=[
  {x:220,y:139,angle:.19, lid:'M118 118 Q201 84 281 128 Q326 149 357 216 Q287 206 245 205 Q174 199 125 162 Z'},
  {x:802,y:246,angle:-.04,lid:'M711 279 Q788 189 915 253 Q930 290 892 311 Q839 329 746 289 L712 285 Z'}
];
// Eye coordinates are relative to the 1030 x 440 crop of the original portrait.
// Keep lashes and lid boundaries stationary while projecting the rotating iris.
function prepare(eye){
  const source=document.createElement('canvas');
  source.width=1030;source.height=440;
  const c=source.getContext('2d',{willReadFrequently:true});
  c.drawImage(portrait,-500,-910);
  const pixels=c.getImageData(0,0,1030,440).data;
  const mask=document.createElement('canvas');
  mask.width=300;mask.height=180;
  const m=mask.getContext('2d');
  m.filter='blur(2px)';
  m.translate(150-eye.x,90-eye.y);
  m.fill(new Path2D(eye.lid));
  const alpha=m.getImageData(0,0,300,180).data;
  const frame=m.createImageData(300,180);
  const left=eye.x<500;
  const base=new Float32Array(300*180*3);
  const shade=new Float32Array(300*180);
  const cos=Math.cos(eye.angle),sin=Math.sin(eye.angle);
  for(let j=0;j<180;j++) for(let i=0;i<300;i++){
    const k=j*300+i;
    if(!alpha[k*4+3]) continue;
    const x=i-150,y=j-90;
    const u=x*cos+y*sin,v=y*cos-x*sin;
    const edge=left ? -.002*u*u+43 : -.0026*u*u+29;
    const shadow=.17+.83*Math.min(1,Math.max(0,(v+edge)/65));
    shade[k]=shadow;
    const bright=(left?138:122)+u*.23;
    const original=((eye.y+y)*1030+eye.x+x)*4;
    const mix=Math.min(1,Math.max(0,(Math.hypot(x,y)-65)/18));
    for(let ch=0;ch<3;ch++){
      base[k*3+ch]=(bright+[5,0,3][ch])*shadow*(1-mix)+pixels[original+ch]*mix;
    }
    frame.data[k*4+3]=alpha[k*4+3];
  }
  return (gx,gy)=>{
    const dx=gx*37,dy=gy*19;
    const sx=Math.sqrt(1-.19*gx*gx),sy=Math.sqrt(1-.12*gy*gy);
    for(let k=0;k<300*180;k++){
      if(!frame.data[k*4+3]) continue;
      const x=k%300-150, y=Math.floor(k/300)-90;
      const u=(x-dx)/sx,v=(y-dy)/sy;
      const radius=Math.hypot(u,v);
      const blend=Math.min(1,Math.max(0,(64-radius)/6));
      // Mirror hidden upper iris detail beneath the lid, without duplicating the catchlight.
      const py=Math.max(-28,v);
      const hidden=Math.min(1,Math.max(0,(-v-10)/23));
      const q=((eye.y+Math.round(-v))*1030+eye.x+Math.round(u))*4;
      const p=((eye.y+Math.round(py))*1030+eye.x+Math.round(u))*4;
      for(let ch=0;ch<3;ch++){
        const iris=(pixels[p+ch]*(1-hidden)+pixels[q+ch]*hidden*.67)*(.54+.46*shade[k]);
        frame.data[k*4+ch]=base[k*3+ch]*(1-blend)+iris*blend;
      }
    }
    ctx.putImageData(frame,eye.x-150,eye.y-90);
  };
}
async function start(){
  await portrait.decode();
  const paint=eyes.map(prepare);
  let cx,cy,scale,tx=0,ty=0,gx=0,gy=0,raf=0,last=0;
  function layout(){
    const w=portrait.clientWidth,h=portrait.clientHeight;
    scale=Math.max(w/portrait.naturalWidth,h/portrait.naturalHeight);
    const align=parseFloat(getComputedStyle(portrait).objectPosition.split(' ')[1])/100;
    const left=(w-portrait.naturalWidth*scale)/2+500*scale;
    const top=(h-portrait.naturalHeight*scale)*align+910*scale;
    Object.assign(canvas.style,{position:'absolute',pointerEvents:'none',left:left+'px',top:top+'px',
      width:1030*scale+'px',height:440*scale+'px'});
    cx=left+511*scale;
    cy=top+192*scale;
  }
  function draw(now){
    const ease=1-Math.exp(-Math.min(45,now-last)/62);
    last=now;
    gx+=(tx-gx)*ease;gy+=(ty-gy)*ease;
    for(const fn of paint) fn(gx,gy);
    canvas.style.opacity=Math.min(1,Math.hypot(gx,gy)*6);
    raf=Math.hypot(gx-tx,gy-ty)>.002 ? requestAnimationFrame(draw) : 0;
  }
  function look(x,y){
    tx=x;ty=y;
    if(!raf){last=performance.now();raf=requestAnimationFrame(draw);}
  }
  layout();
  new ResizeObserver(layout).observe(portrait);
  cover.addEventListener('pointermove',e=>{
    if(reduced.matches) return;
    const rect=portrait.getBoundingClientRect();
    const x=(e.clientX-rect.left-cx)/(460*scale);
    const y=(e.clientY-rect.top-cy)/(480*scale);
    const norm=Math.sqrt(1+x*x+y*y);
    look(x/norm,y/norm);
  });
  cover.addEventListener('pointerleave',()=>look(0,0));
  window.addEventListener('blur',()=>look(0,0));
  reduced.addEventListener('change',()=>look(0,0));
}
start().catch(error=>console.warn('使用静态肖像',error));
