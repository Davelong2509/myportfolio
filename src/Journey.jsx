import { useEffect, useRef, useState } from 'react'

const chapters = [['dashboard','Opening'],['intent','Manifesto'],['projects','Selected work'],['about','The human'],['skills','The craft'],['lab','Experiments'],['services','Services'],['testimonials','Perspectives'],['contact','Next chapter']]
const clamp = (n) => Math.max(0,Math.min(1,n))

export function useJourney(version, paused) {
  const [chapter,setChapter] = useState('dashboard')
  useEffect(()=>{
    const root = document.querySelector('.portfolio')
    if(!root)return
    root.dataset.motion = paused ? 'off' : 'on'
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)')
    let raf=0
    const sections=chapters.map(([id])=>document.getElementById(id)).filter(Boolean)
    const effects=[...root.querySelectorAll('[data-choreograph]')]
    const reveals=[...root.querySelectorAll('[data-reveal]')]
    let revealObserver
    if(!paused&&!reduce.matches&&typeof IntersectionObserver!=='undefined'){
      revealObserver=new IntersectionObserver(entries=>{for(const entry of entries){if(entry.isIntersecting){entry.target.classList.add('reveal-in');revealObserver.unobserve(entry.target)}}},{threshold:.12,rootMargin:'0px 0px -30px 0px'})
      reveals.forEach(el=>{if(!el.classList.contains('reveal-in'))revealObserver.observe(el)})
    }else reveals.forEach(el=>el.classList.add('reveal-in'))
    function hoverMove(event){if(paused||reduce.matches||event.pointerType==='touch')return;const panel=event.target.closest('[data-hover-panel]');if(!panel)return;const rect=panel.getBoundingClientRect();panel.style.setProperty('--hover-x',((event.clientX-rect.left)/rect.width*100)+'%');panel.style.setProperty('--hover-y',((event.clientY-rect.top)/rect.height*100)+'%')}
    root.addEventListener('pointermove',hoverMove,{passive:true})
    function update(){
      raf=0
      const h=window.innerHeight
      const y=window.scrollY
      const motion=!paused&&!reduce.matches
      let current=sections[0]?.id||'dashboard'
      for(const section of sections)if(section.getBoundingClientRect().top<=h*.46)current=section.id
      setChapter(old=>old===current?old:current)
      const max=document.documentElement.scrollHeight-h
      root.style.setProperty('--journey-progress',String(max>0?clamp(y/max):0))
      root.style.setProperty('--hero-exit',String(motion?clamp(y/Math.max(h,1)):0))
      for(const el of effects){
        const r=el.getBoundingClientRect()
        if(!motion){el.style.setProperty('--chapter-p','1');continue}
        if(r.bottom < -100){el.style.setProperty('--chapter-p','1');continue}
        if(r.top>h+100){el.style.setProperty('--chapter-p','0');continue}
        el.style.setProperty('--chapter-p',String(clamp((h*.92-r.top)/Math.max(100,Math.min(r.height,h*.72)))))
      }
    }
    const request=()=>{if(!raf)raf=requestAnimationFrame(update)}
    window.addEventListener('scroll',request,{passive:true})
    window.addEventListener('resize',request)
    reduce.addEventListener('change',request)
    const ro=typeof ResizeObserver!=='undefined'?new ResizeObserver(request):null
    ro?.observe(root)
    update()
    return()=>{cancelAnimationFrame(raf);ro?.disconnect();revealObserver?.disconnect();root.removeEventListener('pointermove',hoverMove);window.removeEventListener('scroll',request);window.removeEventListener('resize',request);reduce.removeEventListener('change',request)}
  },[version,paused])
  return chapter
}

export function ChapterRail({active, hasTestimonials, paused, onToggle}) {
  const available=chapters.filter(([id])=>id!=='testimonials'||hasTestimonials)
  const n=available.findIndex(([id])=>id===active)
  return <aside className="chapter-rail" aria-label="Portfolio chapters">
    <span className="rail-caption">D / INDEX</span>
    <nav aria-label="Chapter navigation">
      {available.map(([id,label],i)=><a href={'#'+id} key={id} aria-current={id===active?'location':undefined} aria-label={label} className={id===active?'current':''}><span className="rail-dot"/><span className="rail-name">{String(i+1).padStart(2,'0')} / {label}</span></a>)}
    </nav>
    <div className="rail-bottom"><span>{String(Math.max(0,n)+1).padStart(2,'0')} / {String(available.length).padStart(2,'0')}</span><button type="button" aria-pressed={paused} onClick={onToggle} title={paused?'Enable motion':'Pause decorative motion'}>{paused?'MOTION OFF':'MOTION ON'} <span aria-hidden="true">{paused?'○':'●'}</span></button></div>
  </aside>
}

// Native vertical scrolling moves a persistent visual stage through the real
// Sanity projects. Text and links stay in the document, with no wheel interception.
const palettes=['#697fa9','#c08b62','#789f94','#a990b7','#b7a16e']
export function ProjectJourney({projects, imageSource, safeLink, paused, onCase}) {
  const ref=useRef(null)
  const [active,setActive]=useState(0)
  const activeRef=useRef(0)
  useEffect(()=>{
    const root=ref.current
    if(!root)return
    const rows=[...root.querySelectorAll('.story-row')]
    let raf=0
    function update(){
      raf=0
      const h=window.innerHeight
      let next=0,nearest=Infinity
      for(let i=0;i<rows.length;i++){
        const rect=rows[i].getBoundingClientRect()
        const distance=Math.abs(rect.top+rect.height/2-h*.54)
        if(distance<nearest){nearest=distance;next=i}
      }
      if(activeRef.current!==next){activeRef.current=next;setActive(next)}
      const row=rows[next]
      const rect=row?.getBoundingClientRect()
      const p=rect?clamp((h*.84-rect.top)/Math.max(1,rect.height+h*.3)):0
      root.style.setProperty('--work-p',String(paused?0.5:p))
    }
    function request(){if(!raf)raf=requestAnimationFrame(update)}
    window.addEventListener('scroll',request,{passive:true});window.addEventListener('resize',request);update()
    return()=>{cancelAnimationFrame(raf);window.removeEventListener('scroll',request);window.removeEventListener('resize',request)}
  },[projects,paused])
  const index=Math.min(active,Math.max(0,projects.length-1))
  if(!projects.length)return null
  const project=projects[index]
  return <div ref={ref} className="project-journey" style={{'--work-tone':palettes[index%palettes.length]}}>
    <div className="work-stage" aria-hidden="true" data-hover-panel>
      <div className="work-stage-top"><span>PROJECT ARCHIVE / SELECTED WORK</span><span>{String(index+1).padStart(2,'0')} — {String(projects.length).padStart(2,'0')}</span></div>
      <div className="work-halo"/>
      <div className="work-deck">
        {projects.map((p,i)=>{
          const src=imageSource(p.image,1440,900)
          return <div key={p._key||i} className={'work-slide '+(i===index?'active':'')} style={{'--slide-tone':palettes[i%palettes.length]}}>
            <div className="work-slide-echo"/>
            <div className="work-slide-frame">
              <div className="frame-bar"><span><i/><i/><i/></span><span>PROJECT / {String(i+1).padStart(2,'0')}</span><span>↗</span></div>
              {src?<img src={src} alt="" width="1440" height="900" loading={i===0?'eager':'lazy'} decoding="async"/>:<div className="exhibit-placeholder">D/</div>}
            </div>
          </div>
        })}
      </div>
      <div className="work-stage-bottom"><div className="stage-track">{projects.map((p,i)=><i key={p._key||i} className={i<=index?'active':''}/>)}</div><span>{project?.title}</span></div>
    </div>
    <div className="work-story">
      <nav className="work-index" aria-label="Jump to project">{projects.map((p,i)=><a key={p._key||i} href={'#work-'+i} aria-current={i===index?'location':undefined} title={p.title}>{String(i+1).padStart(2,'0')}</a>)}</nav>
      {projects.map((p,i)=>{
        const src=imageSource(p.image,1440,900),href=safeLink(p.link)
        return <article className={'story-row '+(i===index?'current':'')} id={'work-'+i} key={p._key||i} data-choreograph data-reveal="right">
          <div className="story-number"><span>PROJECT</span> {String(i+1).padStart(2,'0')}<span> / {String(projects.length).padStart(2,'0')}</span></div>
          <h3>{p.title}</h3><p>{p.description}</p>
          <div className="story-image" data-hover-panel>{src?<img src={src} alt={p.title+' project preview'} width="1440" height="900" loading="lazy" decoding="async"/>:<div className="exhibit-placeholder" aria-hidden="true">D/</div>}</div>
          <div className="tags">{(Array.isArray(p.tags)?p.tags:[]).map((tag,n)=><span key={n}>{tag}</span>)}</div>
          <div className="story-actions"><button type="button" className="button primary exhibit-link" onClick={()=>onCase(p)}>View project details <span aria-hidden="true">↗</span></button>{href&&<a className="button secondary exhibit-link" href={href} target="_blank" rel="noopener noreferrer">Visit website <span aria-hidden="true">↗</span></a>}{p.repo&&safeLink(p.repo)&&<a className="button secondary exhibit-link" href={safeLink(p.repo)} target="_blank" rel="noopener noreferrer">GitHub <span aria-hidden="true">↗</span></a>}</div>
        </article>
      })}
    </div>
  </div>
}

const studies=[
  {label:'Precision',detail:'A quick, controlled deceleration.',curve:'cubic-bezier(.16,1,.3,1)',ms:700,points:'0,96 18,23 39,7 70,2 100,0'},
  {label:'Elasticity',detail:'A small overshoot gives motion a sense of life.',curve:'cubic-bezier(.34,1.56,.64,1)',ms:1000,points:'0,96 22,24 42,-9 64,-4 82,1 100,0'},
  {label:'Weight',detail:'Slow acceleration, then a deliberate landing.',curve:'cubic-bezier(.65,0,.35,1)',ms:1200,points:'0,96 20,93 39,74 60,24 80,3 100,0'}
]

// A real, interactive miniature motion study; controls change the same
// timing model used for the demonstration, not just a decorative label.
export function MotionStudy({paused}) {
  const [selected,setSelected]=useState(0)
  const [run,setRun]=useState(0)
  const [seen,setSeen]=useState(false)
  const stageRef=useRef(null)
  const tileRef=useRef(null)
  const clockRef=useRef(null)
  const study=studies[selected]
  useEffect(()=>{
    if(typeof IntersectionObserver==='undefined'){setSeen(true);return}
    const observer=new IntersectionObserver(([entry])=>{if(entry.isIntersecting){setSeen(true);observer.disconnect()}},{threshold:.35})
    if(stageRef.current)observer.observe(stageRef.current)
    return()=>observer.disconnect()
  },[])
  useEffect(()=>{
    const tile=tileRef.current,clock=clockRef.current
    if(!tile||!clock||!seen)return
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if(paused||reduced||!tile.animate){tile.style.transform='none';clock.style.transform='scaleX(1)';return}
    const a=tile.animate([{transform:'translateX(-110%) rotate(-12deg) scale(.72)',opacity:.35},{transform:'translateX(0) rotate(0) scale(1)',opacity:1}],{duration:study.ms,easing:study.curve,fill:'both'})
    const b=clock.animate([{transform:'scaleX(0)'},{transform:'scaleX(1)'}],{duration:study.ms,easing:'linear',fill:'both'})
    return()=>{a.cancel();b.cancel()}
  },[run,selected,paused,study,seen])
  return <div className="motion-study" data-choreograph data-reveal="up" ref={stageRef}>
    <div className="study-controls"><p className="eyebrow"><span>LIVE</span> / MOTION STUDY 01</p><h3>Feel the difference.</h3><p>Same movement. Different timing. Try each motion curve.</p><div className="study-options" role="group" aria-label="Motion timing">{studies.map((s,i)=><button type="button" key={s.label} aria-pressed={selected===i} onClick={()=>{setSelected(i);setRun(n=>n+1)}}><span>0{i+1}</span>{s.label}<span aria-hidden="true">{selected===i?'●':'○'}</span></button>)}</div><p className="study-detail">{study.detail}</p><button type="button" className="button secondary" onClick={()=>setRun(n=>n+1)} disabled={paused}>Replay motion <span aria-hidden="true">↻</span></button></div>
    <div className="study-stage"><div className="study-stage-top"><span>EASING / {study.label.toUpperCase()}</span><span>{study.ms} MS</span></div><div className="study-field"><div className="study-target"/><div ref={tileRef} className="study-tile" aria-hidden="true"><span>D.</span><i/></div><svg viewBox="-5 -12 110 114" className="study-curve" aria-hidden="true"><path d="M0 0V100H100" fill="none" stroke="currentColor" strokeOpacity=".2"/><polyline points={study.points} fill="none" stroke="currentColor" strokeWidth="1.5" vectorEffect="non-scaling-stroke"/></svg></div><div className="study-timeline"><i ref={clockRef}/></div><div className="study-stage-bottom"><span>START</span><span>ARRIVAL</span></div></div>
  </div>
}

export function ProjectPrelude({projects,imageSource}){
  const frames=projects.slice(0,3).map(p=>({title:p.title,src:imageSource(p.image,960,600)})).filter(p=>p.src)
  if(!frames.length)return null
  return <div className="project-prelude" data-choreograph data-reveal="up" aria-label="A glimpse of selected projects">
    <div className="prelude-caption"><span>FIELD NOTES / THE WORK</span><span>DESIGN IN PRACTICE / 0{frames.length}</span></div>
    <div className="prelude-images">{frames.map((p,i)=><figure key={i} className={'prelude-frame prelude-'+i}><img src={p.src} width="960" height="600" loading="lazy" decoding="async" alt={p.title+' project preview'}/><figcaption>{p.title}</figcaption></figure>)}</div>
    <div className="prelude-caption bottom"><span>THE NEXT CHAPTER</span><a href="#projects">Explore the archive <span aria-hidden="true">↓</span></a></div>
  </div>
}

export function Voices({items,paused}){
  const [active,setActive]=useState(0)
  const index=Math.min(active,Math.max(0,items.length-1))
  const voice=items[index]
  if(!voice)return null
  const next=(delta)=>setActive((index+delta+items.length)%items.length)
  return <div className="voices" data-choreograph data-reveal="up">
    <div className="voices-meta"><span>PERSPECTIVES / {String(index+1).padStart(2,'0')}</span><span>{String(items.length).padStart(2,'0')} VOICES</span></div>
    <figure className={'voice '+(paused?'static':'')} key={voice._key||index}>
      <span className="voice-mark" aria-hidden="true">“</span><blockquote>{voice.quote}</blockquote><figcaption><strong>{voice.author}</strong><span>{[voice.role,voice.company].filter(Boolean).join(' · ')}</span></figcaption>
    </figure>
    {items.length>1&&<div className="voices-nav"><div className="voices-steps" aria-label="Choose testimonial">{items.map((v,i)=><button key={v._key||i} type="button" aria-pressed={i===index} onClick={()=>setActive(i)} aria-label={'Show testimonial '+(i+1)}>{String(i+1).padStart(2,'0')}</button>)}</div><div className="voices-arrows"><button type="button" onClick={()=>next(-1)} aria-label="Previous testimonial">←</button><button type="button" onClick={()=>next(1)} aria-label="Next testimonial">→</button></div></div>}
  </div>
}
