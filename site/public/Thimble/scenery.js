// Paint a stepped winter landscape in whole pixels. Only the snow moves.
function winterScene(canvas, flakes) {
  const c=canvas.getContext('2d');
  let state;
  const rand=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
  const rect=(x,y,w,h,tint)=>{
    c.fillStyle=tint;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));
  };
  function clouds(x,y,w) {
    for(const [offset,color] of [[2,'#c1e4fc'],[0,'#e9f8ff']]) {
      const base=y+offset;
      const box=(a,b,f,h)=>rect(x+w*a,base-b,w*f,h,color);
      box(.04,0,.92,2);box(.1,2,.75,2);box(.14,4,.17,2);
      box(.23,6,.31,3);box(.31,9,.2,3);box(.35,11,.12,2);
      box(.3,4,.45,3);box(.49,8,.1,3);box(.62,6,.08,2);
    }
    rect(x-3,y+1,5,1,'#edfaff');
    rect(x+w+1,y+1,4,1,'#e3f6ff');
  }
  function pine(x,y,h,far=false) {
    const mid='#23627e',shadow='#163e62',white='#fffefa';
    const tip=far?'#c7e2f4':white, dk=far?'#6397bd':shadow, m=far?'#8cbdd9':mid;
    const radius=Math.round(h*.26);
    if(!far) {
      rect(x-radius,y+1,radius*2+4,1,'#b9dbf4');
      rect(x-2,y-8,4,9,shadow);rect(x-1,y-7,1,7,'#8e6559');
    }
    for(let tier=2;tier>=0;tier--) {
      const height=Math.round(h*(.45-tier*.012)), top=y-h+Math.round(tier*h*.255);
      const r=Math.ceil(radius*(.58+tier*.21));
      for(let i=0;i<height;i++) {
        const t=i/height;
        const w=Math.floor(r*(t*.78+t*t*.25));
        rect(x-w,top+i,2*w+1,1,dk);
        if(i<height-2)rect(x-w,top+i,w+1,1,m);
        const snow=Math.round(height*.58+Math.sin(i*.6)*.7);
        if(i<snow || (i<snow+2 && i>2)) {
          rect(x-w,top+i,w*2+1,1,far?tip:'#9ecce9');
          if(!far)rect(x-w,top+i,w+1+Math.round(w*.25),1,tip);
        }
      }
      if(!far) {
        rect(x+1,top+Math.round(height*.5),Math.max(1,r*.35),2,tip);
        rect(x-r+1,top+height-2,2,1,mid);
        rect(x-1,top+height-3,3,2,dk);
      }
    }
  }
  function cottage(x,y) {
    const r=(a,b,w,h,col)=>rect(x+a,y+b,w,h,col);
    for (let i=0;i<13;i++) {
      const z=1+i*1.1, t=Math.sin(i*.47)*1.9;
      r(10+t,-21-z,1+i*.15,2,'#fafdfe');
    }
    const ink='#233954', timber='#b25d3a',light='#f9a45a', glass='#ffe298';
    r(-13,-9,29,11,ink);r(-12,-8,26,9,timber);
    for(let j=-8;j<1;j+=2)r(-11,j,24,1,'#833e37');
    r(8,-21,5,10,ink);r(9,-22,3,6,timber);r(8,-23,5,2,'#fff');
    for(let j=0;j<12;j++) {
      r(-6-j,-19+j,14+j*2,2,ink);
      r(-5-j,-19+j,12+j*2,1,j%3===1?'#c8e8fa':'#fffef5');
      if(j>1)r(-5-j,-18+j,j*2-2,2,ink);
      if(j>2)r(-4-j,-18+j,j*2-4,2,timber);
    }
    r(-15,-8,4,1,'#fff');r(-8,-11,4,1,'#fff');
    r(-8,-6,6,8,ink);r(-7,-5,4,7,'#745044');r(-6,-4,2,3,light);
    r(-7,-13,4,4,ink);r(-6,-12,2,2,glass);
    r(2,-6,10,6,ink);r(3,-5,8,4,light);
    r(3,-5,3,3,glass);r(8,-5,3,3,glass);r(6,-5,2,4,ink);
    r(1,0,12,1,'white');r(-15,-1,5,3,'white');
    for(let i=0;i<6;i++)r(-6-i*1.6,2+2*i,4+i*.5,1,'#b3d8f2');
  }
  function draw() {
    state=48485;
    const w=canvas.clientWidth,h=canvas.clientHeight,scale=Math.min(4,Math.max(2,Math.round(w/410)));
    if(!w||!h)return;
    const W=canvas.width=Math.ceil(w/scale), H=canvas.height=Math.ceil(h/scale);
    const slim=w<720,ground=H-(slim?11:17);
    const g=c.createLinearGradient(0,0,0,H);
    g.addColorStop(0,'#95d4fb');g.addColorStop(.5,'#b9e5ff');g.addColorStop(.82,'#e8f6ff');g.addColorStop(1,'#fbf8e5');
    rect(0,0,W,H,g);
    clouds(-12,H*.31,62);clouds(W*.13,H*.21,40);clouds(W*.76,H*.22,63);clouds(W-31,H*.47,54);
    if(!slim){clouds(W*.29,H*.62,57);clouds(W*.6,H*.59,39);}
    // Build each range from a series of stepped, snow-lined peaks.
    for(let k=0;k<2;k++) {
      const ridge=Array(W).fill(0);
      for(let i=-30;i<W+30;) {
        const ht=(k?16:22)+rand()*H*.14;
        const x0=Math.round(i);
        for(let x=0;x<W;x++) {
          let d=x-x0;
          const jitter=Math.sin(d*.4+i)+.4*Math.sin(d*1.5)+.5*Math.cos(d*.14);
          const z=ht-Math.abs(d)*(d>0?.64:.81)-jitter;
          if(z>ridge[x]) {
            ridge[x]=z;
            const y=ground-Math.round(z);
            rect(x,y,1,H-y,k?(d>0?'#88bada':'#9ecdec'):(d>0?'#afd6ed':'#ceeafa'));
            const cap=(ht*.34-Math.abs(d)*.45+2*Math.cos(d*.6)+Math.sin(d*.4+i))*(d>0?.65:1);
            if(cap>0)rect(x,y,1,Math.ceil(cap),d>0?'#d6edf9':'#f9fdff');
          }
        }
        i+=32+rand()*56;
      }
    }
    for(let x=-2;x<W+4;x+=3) {
      const y=ground-5-Math.sin(x*.04)*4;
      pine(x,y,6+12*rand(),true);
    }
    for(let x=0;x<W;x++) {
      const y=Math.floor(ground-6*Math.cos(5.7*x/W)-1.5*Math.sin(x*.062));
      rect(x,y,1,H-y,'#e8f6ff');
      rect(x,y,1,1,'#fcfdff');
      rect(x,ground+5+3*Math.sin(x*.04),1,30,'#fffef8');
    }
    if(!slim) {
      pine(W*.021,ground,38);pine(W*.073,ground-4,27);pine(W*.132,ground+2,18);
      pine(W*.17,ground+8,26);pine(W*.215,ground+7,13);
      pine(W*.799,ground+5,17);pine(W*.903,ground-1,24);
      cottage(W*.858,ground+1);
      pine(W*.975,ground+1,40);pine(W*.946,ground+3,26);
    } else {
      pine(4,ground,21);pine(16,ground+3,30);
      pine(W-14,ground,26);pine(W-2,ground+5,34);
    }
    for(let i=0;i<W/5;i++) {
      const x=rand()*W;
      if(x>W*.28 && x<W*.72)continue;
      rect(x,ground+6+rand()*9,1+rand()*2,1,'#c2e1f4');
    }
  }
  const observer=new ResizeObserver(draw);observer.observe(canvas);draw();
  for(let i=0;i<75;i++) {
    const s=document.createElement('b');
    const v=2+rand()*2;
    s.style.cssText='left:'+rand()*100+'%;width:'+v+'px;animation-duration:'+(12+rand()*19)+'s;animation-delay:-'+(rand()*30)+'s;opacity:'+(.46+rand()*.51);
    flakes.append(s);
  }
}
