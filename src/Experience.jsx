import { useEffect, useRef, useState } from 'react'

const vertex = 'attribute vec2 aPosition; void main(){ gl_Position=vec4(aPosition,0.0,1.0); }'

// Original ray-marched sculptural D: extruded, bevelled, twisted metal,
// illuminated by a procedural photographic studio environment.
const fragment = `
precision highp float;
uniform vec2 uResolution;
uniform vec2 uPointer;
uniform float uTime;
uniform float uScroll;
uniform float uMode;
mat2 rot(float a){float s=sin(a),c=cos(a);return mat2(c,-s,s,c);}
float shapeD(vec2 p,float r,float left){
  return max(length(vec2(max(p.x+0.20,0.0),p.y))-r,-p.x-left);
}
float model(vec3 p){
  p.xy=rot(-0.14+0.08*sin(uTime*.4))*p.xy;
  p.xz=rot(0.28+0.24*sin(uTime*.45)+uPointer.x*.45+uScroll*.8)*p.xz;
  p.yz=rot(-0.13+uPointer.y*.22+uScroll*.24)*p.yz;
  p.xz=rot(p.y*.37)*p.xz;
  float a=shapeD(p.xy,1.02,0.94);
  float b=shapeD(p.xy,0.59,0.51);
  float ring=max(a,-b);
  vec2 d=vec2(ring,abs(p.z)-.18);
  return length(max(d,0.0))+min(max(d.x,d.y),0.0)-.075;
}
vec3 normalAt(vec3 p){
  vec2 e=vec2(.002,0.);
  return normalize(vec3(model(p+e.xyy)-model(p-e.xyy),model(p+e.yxy)-model(p-e.yxy),model(p+e.yyx)-model(p-e.yyx)));
}
vec3 environment(vec3 r){
  vec3 deep=mix(vec3(.032,.055,.11),vec3(.12,.037,.014),uMode);
  vec3 hot=mix(vec3(.31,.53,1.),vec3(1.,.30,.08),uMode);
  vec3 col=deep+vec3(.09)*max(r.y,0.);
  float key=pow(max(dot(r,normalize(vec3(-.7,.9,.6))),0.),12.);
  float rim=pow(max(dot(r,normalize(vec3(.8,.15,-.6))),0.),24.);
  float soft=exp(-pow((r.y-.24)*9.,2.))*smoothstep(-.6,-.1,r.x);
  float strip=exp(-pow((r.x+.36)*16.,2.))*smoothstep(-.7,.5,r.y);
  float band=exp(-pow((r.y+.48)*12.,2.));
  col+=key*vec3(2.6,2.4,2.1)+rim*hot*3.6+soft*vec3(.85,.92,1.3)+strip*vec3(1.5)+band*hot*.55;
  return col;
}
void main(){
  vec2 uv=(gl_FragCoord.xy-.5*uResolution)/uResolution.y;
  vec2 s=uv;
  float aspect=uResolution.x/uResolution.y;
  float off=aspect>1.65 ? .36 : (aspect>1.25 ? .17 : 0.);
  uv.x-=off;
  uv.y+=.015+uScroll*.11;
  float zoom=1.+uScroll*.22;
  vec3 ro=vec3(0.,0.,4.4);
  vec3 rd=normalize(vec3(uv*2.25/zoom,-1.8));
  float glow=exp(-2.7*length((s-vec2(off,-.02))*vec2(.86,1.)));
  vec3 tint=mix(vec3(.09,.15,.34),vec3(.32,.10,.042),uMode);
  vec3 bg=vec3(.022,.024,.034)+tint*glow*.78;
  bg+=vec3(.042,.048,.06)*exp(-pow((s.y+.47)*12.,2.))*exp(-pow((s.x-off)*2.1,2.));
  float t=0.,h=0.;
  bool hit=false;
  for(int i=0;i<76;i++){
    vec3 p=ro+rd*t;
    h=model(p);
    if(h<.0025){hit=true;break;}
    t+=max(.002,h*.67);
    if(t>8.)break;
  }
  vec3 col=bg;
  if(hit){
    vec3 p=ro+rd*t;
    vec3 n=normalAt(p);
    vec3 r=reflect(rd,n);
    float fres=pow(1.-max(dot(-rd,n),0.),3.);
    vec3 env=environment(r);
    float diffuse=max(dot(n,normalize(vec3(-.6,.8,.8))),0.);
    float grain=sin(p.y*850.+p.x*120.)*.016;
    col=env*(.79+.31*fres)+diffuse*vec3(.12,.13,.15)+grain;
    col+=fres*mix(vec3(.10,.18,.4),vec3(.5,.13,.03),uMode);
    col=col/(1.+col*.48);
  }
  float noise=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5;
  col+=noise*.022;
  col*=1.-.30*smoothstep(.25,1.1,length(s));
  gl_FragColor=vec4(pow(max(col,0.),vec3(.88)),1.);
}
`

export function SignatureScene({motionOff=false}) {
  const canvasRef=useRef(null)
  const stageRef=useRef(null)
  const settings=useRef({paused:false,mode:0,globalPaused:motionOff})
  const [paused,setPaused]=useState(false)
  const [mode,setMode]=useState(0)
  const [available,setAvailable]=useState(false)
  useEffect(()=>{settings.current.globalPaused=motionOff;stageRef.current?.dispatchEvent(new Event('signature-settings'))},[motionOff])
  useEffect(()=>{
    const canvas=canvasRef.current, stage=stageRef.current
    const gl=canvas.getContext('webgl',{alpha:false,antialias:false,powerPreference:'low-power'})
    if(!gl)return
    function shader(type,source){
      const s=gl.createShader(type)
      gl.shaderSource(s,source);gl.compileShader(s)
      if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){gl.deleteShader(s);return null}
      return s
    }
    const vs=shader(gl.VERTEX_SHADER,vertex), fs=shader(gl.FRAGMENT_SHADER,fragment)
    if(!vs||!fs){if(vs)gl.deleteShader(vs);if(fs)gl.deleteShader(fs);return}
    const program=gl.createProgram()
    gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program)
    if(!gl.getProgramParameter(program,gl.LINK_STATUS)){gl.deleteProgram(program);gl.deleteShader(vs);gl.deleteShader(fs);return}
    gl.useProgram(program)
    const buffer=gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer)
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW)
    const attr=gl.getAttribLocation(program,'aPosition')
    gl.enableVertexAttribArray(attr);gl.vertexAttribPointer(attr,2,gl.FLOAT,false,0,0)
    const res=gl.getUniformLocation(program,'uResolution'), pointer=gl.getUniformLocation(program,'uPointer'), timeLoc=gl.getUniformLocation(program,'uTime'), scrollLoc=gl.getUniformLocation(program,'uScroll'), modeLoc=gl.getUniformLocation(program,'uMode')
    const reduce=window.matchMedia('(prefers-reduced-motion: reduce)')
    let frame=0,visible=true,lost=false,prev=0,time=0,px=0,py=0,tx=0,ty=0,scroll=0,light=0,lastRender=0
    function draw(){
      if(lost)return
      gl.uniform2f(res,canvas.width,canvas.height)
      gl.uniform2f(pointer,px,py);gl.uniform1f(timeLoc,time)
      gl.uniform1f(scrollLoc,scroll);gl.uniform1f(modeLoc,light)
      gl.drawArrays(gl.TRIANGLES,0,3)
    }
    function resize(){
      const {width,height}=stage.getBoundingClientRect()
      const ratio=Math.min(window.devicePixelRatio||1,1.25,880/Math.max(width,1),560/Math.max(height,1))
      canvas.width=Math.max(1,Math.round(width*ratio));canvas.height=Math.max(1,Math.round(height*ratio))
      gl.viewport(0,0,canvas.width,canvas.height);draw()
    }
    function tick(now){
      frame=0
      if(lost||!visible||document.hidden)return
      const dt=prev?Math.min(.05,(now-prev)/1000):0;prev=now
      if(!settings.current.paused&&!settings.current.globalPaused&&!reduce.matches){
        time+=dt;px+=(tx-px)*.055;py+=(ty-py)*.055
        const p=Math.max(0,Math.min(1,-stage.getBoundingClientRect().top/Math.max(stage.offsetHeight,1)))
        scroll+=(p-scroll)*.07
      }
      light=reduce.matches?settings.current.mode:light+(settings.current.mode-light)*.09
      if(!lastRender||now-lastRender>32||settings.current.paused||settings.current.globalPaused||reduce.matches){draw();lastRender=now}
      if((!settings.current.paused&&!settings.current.globalPaused&&!reduce.matches)||Math.abs(settings.current.mode-light)>.005) frame=requestAnimationFrame(tick)
    }
    function sync(){cancelAnimationFrame(frame);frame=0;prev=0;lastRender=0;if(visible&&!document.hidden&&!lost)frame=requestAnimationFrame(tick)}
    function move(e){const r=stage.getBoundingClientRect();tx=(e.clientX-r.left)/r.width*2-1;ty=(e.clientY-r.top)/r.height*2-1}
    function leave(){tx=0;ty=0}
    function lose(e){e.preventDefault();lost=true;cancelAnimationFrame(frame);setAvailable(false)}
    const ro=typeof ResizeObserver!=='undefined'?new ResizeObserver(resize):null
    const io=typeof IntersectionObserver!=='undefined'?new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()}):null
    ro?.observe(stage);io?.observe(stage)
    stage.addEventListener('pointermove',move);stage.addEventListener('pointerleave',leave);stage.addEventListener('signature-settings',sync);reduce.addEventListener('change',sync)
    canvas.addEventListener('webglcontextlost',lose)
    document.addEventListener('visibilitychange',sync);window.addEventListener('resize',resize)
    resize();setAvailable(true);sync()
    return()=>{cancelAnimationFrame(frame);ro?.disconnect();io?.disconnect();stage.removeEventListener('pointermove',move);stage.removeEventListener('pointerleave',leave);stage.removeEventListener('signature-settings',sync);reduce.removeEventListener('change',sync);canvas.removeEventListener('webglcontextlost',lose);document.removeEventListener('visibilitychange',sync);window.removeEventListener('resize',resize);gl.deleteBuffer(buffer);gl.deleteProgram(program);gl.deleteShader(vs);gl.deleteShader(fs)}
  },[])
  return <div className="signature-scene" ref={stageRef}>
    <div className="signature-fallback" aria-hidden="true"><svg viewBox="0 0 400 400"><defs><linearGradient id="metal-d" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#f2e9d9"/><stop offset=".28" stopColor="#778dbb"/><stop offset=".53" stopColor="#141e42"/><stop offset=".75" stopColor="#a4b5e9"/><stop offset="1" stopColor="#343b51"/></linearGradient></defs><path d="M100 60H198C292 60 343 124 343 200S292 340 198 340H100ZM157 114V286H196C251 286 284 251 284 200S251 114 196 114Z" fill="url(#metal-d)" fillRule="evenodd" stroke="#c3d5fa" strokeWidth="1.5" transform="rotate(-14 200 200)"/></svg></div>
    <canvas ref={canvasRef} className={available?'signature-canvas ready':'signature-canvas'} aria-hidden="true"/>
    <div className="scene-vignette" aria-hidden="true"/>
    <div className="scene-controls"><span className="scene-caption">D / STUDY 001 <span>•</span> {available?'REAL-TIME MATERIAL':'STILL FRAME'}</span>{available&&<div className="scene-buttons"><button type="button" aria-pressed={mode===1} onClick={()=>{const next=mode?0:1;settings.current.mode=next;setMode(next);stageRef.current?.dispatchEvent(new Event('signature-settings'))}}>LIGHT / {mode?'02':'01'}</button><button type="button" aria-pressed={paused||motionOff} disabled={motionOff} onClick={()=>{settings.current.paused=!paused;setPaused(!paused);stageRef.current?.dispatchEvent(new Event('signature-settings'))}}>{motionOff?'MOTION OFF':paused?'PLAY':'PAUSE'} <span aria-hidden="true">{paused?'▶':'Ⅱ'}</span></button></div>}</div>
  </div>
}

export function useExperienceMotion(contentVersion){
  useEffect(()=>{
    const root=document.querySelector('.portfolio')
    if(!root)return
    const media=window.matchMedia('(prefers-reduced-motion: reduce)')
    let raf=0
    const update=()=>{
      raf=0
      const height=window.innerHeight
      const max=document.documentElement.scrollHeight-height
      root.style.setProperty('--page-progress',String(max>0?Math.max(0,Math.min(1,window.scrollY/max)):0))
      if(!media.matches){
        root.querySelectorAll('.exhibit').forEach(el=>{
          const rect=el.getBoundingClientRect()
          if(rect.bottom<0||rect.top>height)return
          const p=Math.max(0,Math.min(1,(height-rect.top)/(height+rect.height)))
          el.style.setProperty('--exhibit-progress',String(p))
        })
      }
    }
    const request=()=>{if(!raf)raf=requestAnimationFrame(update)}
    window.addEventListener('scroll',request,{passive:true});window.addEventListener('resize',request);update()
    let observer
    if(!media.matches&&typeof IntersectionObserver!=='undefined'){
      observer=new IntersectionObserver(entries=>{for(const entry of entries)if(entry.isIntersecting){entry.target.classList.add('entered');observer.unobserve(entry.target)}},{threshold:.12})
      root.querySelectorAll('.section-heading,.exhibit,.about-grid,.skill-card,.quote-card,.contact-grid,.interlude').forEach(el=>observer.observe(el))
    }
    return()=>{cancelAnimationFrame(raf);observer?.disconnect();window.removeEventListener('scroll',request);window.removeEventListener('resize',request)}
  },[contentVersion])
}
