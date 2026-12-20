// V5 is in millimetres. Local +X is right, +Y is up, +Z is out of the glass.
function makeDevice(mount, mesh, oled, lost) {
  const canvas=document.createElement('canvas');
  const gl=mesh && canvas.getContext('webgl',{alpha:true,antialias:true,depth:true});
  if(!gl)throw Error(mesh?'WebGL unavailable':'Case mesh missing');
  const program=gl.createProgram();
  function shader(kind,source){
    const s=gl.createShader(kind);
    gl.shaderSource(s,source); gl.compileShader(s);
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s));
    gl.attachShader(program,s);
  }
  shader(gl.VERTEX_SHADER,`
    attribute vec3 p, n;
    uniform vec3 angle;
    uniform float push;
    uniform highp int part;
    varying highp vec3 norm, pos, eye;
    void main(){
      vec3 c=cos(angle),s=sin(angle);
      mat3 rx=mat3(1,0,0,0,c.x,s.x,0,-s.x,c.x);
      mat3 ry=mat3(c.y,0,-s.y,0,1,0,s.y,0,c.y);
      mat3 rz=mat3(c.z,s.z,0,-s.z,c.z,0,0,0,1);
      mat3 rot=rz*ry*rx;
      pos=p;
      if(part==2) pos.x-=push*1.48;
      eye=rot*pos;
      norm=rot*n;
      gl_Position=vec4(eye.xy/34.,-eye.z/51.,1.-eye.z/199.);
    }`);
  shader(gl.FRAGMENT_SHADER,`
    precision highp float;
    uniform sampler2D display;
    uniform float light;
    uniform highp int part;
    varying highp vec3 norm,pos,eye;
    float noise(vec3 p){
      vec3 v=fract(p*vec3(.1031,.1030,.0973));
      v+=dot(v,v.yzx+33.33);
      return fract((v.x+v.y)*v.z)-.5;
    }
    void main(){
      vec3 N=normalize(norm);
      vec3 L=normalize(vec3(-.5,.78,.93));
      vec3 V=normalize(vec3(0.,0.,199.)-eye);
      float d=dot(N,L);
      float rim=pow(1.-clamp(dot(N,V),0.,1.),3.);
      vec3 color;
      if (part==1){
        vec2 uv=(pos.xy-vec2(0.,3.125))*vec2(1.,-1.)/26.55+.5;
        float edge=max(abs(uv.x-.5),abs(uv.y-.5));
        float pix=edge>.5?0.:texture2D(display,uv).r;
        float sheen=smoothstep(.5,1.52,dot(uv,vec2(-.56,-1.))+1.-N.y*.7+N.x*.35);
        color=vec3(.029,.042,.069)+.085*sheen+.1*rim;
        color+=vec3(.92,.98,1.)*pix*light;
      }else if(part==0){
        // The print bed gives the face a fine stipple. Layers wrap the walls.
        float face=smoothstep(6.85,7.75,pos.z);
        float grain=.047*noise(floor(pos*9.))+.017*noise(floor(pos*5.));
        float line=.006*cos(31.416*pos.z);
        float ao=1.-.18*exp(-abs(pos.z+5.75)*7.);
        if(pos.z>6. && abs(pos.x)<14.2 && abs(pos.y-3.125)<14.3)
           ao*=.77+.23*smoothstep(6.68,7.75,pos.z);
        if(pos.x>15. && length(pos.yz-vec2(1.125,.5))<4.2)
           ao*=.44+.56*smoothstep(16.6,19.15,pos.x);
        if(pos.y>22. && abs(pos.x-11.375)<5.3 && abs(pos.z-.8)<3.6)
           ao*=.47+.53*smoothstep(23.,25.68,pos.y);
        float side=.038*max(0.,N.x);
        float lum=.79+.224*d+.018*max(0.,d)+.001*eye.y+side;
        color=vec3(1.,.992,.963)*lum+vec3(-.025,0.,.041)*(.6-d);
        color+=mix(line+grain*.55,grain,face);
        color*=ao;
        color+=.035*rim+.08*pow(max(0.,dot(N,normalize(L+V))),14.);
      }else{
        float k=part==3?.42:.062;
        color=vec3(.9,.98,1.)*(k+(part==3?.36:.064)*d+.043*rim);
        color+=(part==3?.6:.14)*pow(max(0.,dot(N,normalize(L+V))),18.);
      }
      gl_FragColor=vec4(color,1.);
    }`);
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const uni=name=>gl.getUniformLocation(program,name);
  const angle=uni('angle'), push=uni('push'), light=uni('light'), part=uni('part');
  const p=gl.getAttribLocation(program,'p'), n=gl.getAttribLocation(program,'n');
  gl.enableVertexAttribArray(p);gl.enableVertexAttribArray(n);
  const counts=new Uint32Array(mesh,0,2);
  const raw=new Int16Array(mesh,8,counts[0]*6);
  const verts=Array.from(raw,(v,i)=>v/(i%6<3?1000:32767));
  const indices=new Uint16Array(mesh,8+raw.byteLength,counts[1]);
  const ranges=[];
  function add(material,build){
    const start=verts.length/6;
    build(); ranges.push([material,start,verts.length/6-start]);
  }
  function quad(a,b,c,d,normal){
    for(const v of [a,b,c,a,c,d]) verts.push(...v,...(normal||[]));
  }
  function box(x,y,z,w,h,d){
    const corners=Array.from({length:8},(_,i)=>[x+(i&1?w:-w)/2,y+(i&2?h:-h)/2,z+(i&4?d:-d)/2]);
    for(const [a,b,c,d,n] of [[0,2,6,4,[-1,0,0]],[1,3,7,5,[1,0,0]],
        [0,1,5,4,[0,-1,0]],[2,3,7,6,[0,1,0]],[0,1,3,2,[0,0,-1]],[4,5,7,6,[0,0,1]]])
      quad(corners[a],corners[b],corners[c],corners[d],n);
  }
  add(1,()=>quad([-15,-12,6.71],[15,-12,6.71],[15,18.25,6.71],[-15,18.25,6.71],[0,0,1]));
  add(4,()=>{
    box(16.1,1.125,.5,.6,7,7); // switch base
    box(11.375,23,.8,7,.6,3.8);
    box(12.375,24.52,.8,1.88,2.72,1.63);
    box(-17.96,11.525,-2.95,.36,10,5);
    box(-18.32,11.525,-2.95,.7,6.6,.62);
  });
  // USB-C socket lip follows a short capsule around the tongue.
  add(3,()=>{
    function lip(i,x,r){
      const t=i*Math.PI/20;
      return [x,11.525+(i<=20?2.72:-2.72)+r*Math.sin(t),-2.95+r*Math.cos(t)];
    }
    for(let i=0;i<=40;i++){
      const j=(i+1)%41;
      quad(lip(i,-18.86,1.67),lip(j,-18.86,1.67),lip(j,-18.86,1.39),lip(i,-18.86,1.39),[-1,0,0]);
      quad(lip(i,-18.86,1.67),lip(j,-18.86,1.67),lip(j,-18,1.67),lip(i,-18,1.67),[0,Math.sin(i*Math.PI/20),Math.cos(i*Math.PI/20)]);
    }
  });
  add(2,()=>{
    const curve=[[15.7,1.54,0],[20.39,1.54,0],[20.55,1.48,.63],[20.63,1.32,1.3],[20.64,0,Math.PI/2]];
    function tip(k,i){
      const [x,r,a]=curve[k],t=i*Math.PI/20,c=Math.cos(t),s=Math.sin(t);
      return [x,1.125+r*c,.5+r*s,Math.sin(a),Math.cos(a)*c,Math.cos(a)*s];
    }
    for(let k=1;k<curve.length;k++)for(let i=0;i<40;i++)
      quad(tip(k-1,i),tip(k-1,i+1),tip(k,i+1),tip(k,i));
  });
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(verts),gl.STATIC_DRAW);
  gl.vertexAttribPointer(p,3,gl.FLOAT,false,24,0);gl.vertexAttribPointer(n,3,gl.FLOAT,false,24,12);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);
  gl.enable(gl.DEPTH_TEST);
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
  for(const key of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,key,gl.NEAREST);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,128,128,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
  mount.replaceChildren(canvas);
  let size=0;
  const resize=()=>{ size=Math.min(1680,Math.round(mount.clientWidth*Math.max(1.4,devicePixelRatio))); };
  const ro=new ResizeObserver(resize);ro.observe(mount); resize();
  let lastPose='';
  const view={draw(x,y,press,bright,changed){
    const pose=[Math.round(x*3000),Math.round(y*3000),Math.round(press*50),bright].join(',');
    if(size!==canvas.width){
      canvas.width=canvas.height=size;
      gl.viewport(0,0,size,size);
    }else if(!changed && pose===lastPose)return;
    lastPose=pose;
    if(changed)gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,oled);
    gl.uniform3f(angle,y*.64+.158,x*.64-.225,-.048-x*.072);
    gl.uniform1f(push,press);gl.uniform1f(light,bright);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.uniform1i(part,0);gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0);
    for(const [mat,start,count] of ranges){
      gl.uniform1i(part,mat);gl.drawArrays(gl.TRIANGLES,start,count);
    }
  }};
  canvas.addEventListener('webglcontextlost',()=>{
    ro.disconnect(); lost();
  });
  return view;
}

// Keep all controls and the real framebuffer available on non-WebGL browsers.
function flatDevice(mount,oled){
  const shell=document.createElement('div');
  shell.className='simpleCase';
  const plunger=document.createElement('i');
  shell.append(oled,plunger);
  mount.replaceChildren(shell);
  return {draw(x,y,press,bright){
    shell.style.transform='perspective(850px) rotateZ(-3deg) rotateY('+(x*32-9)+'deg) rotateX('+(5+y*32)+'deg)';
    plunger.style.transform='translateX('+(-press*42)+'%)';
    oled.style.filter='brightness('+bright+')';
  }};
}
