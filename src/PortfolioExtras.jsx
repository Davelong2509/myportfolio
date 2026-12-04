import { useEffect, useRef, useState } from 'react'

export function Overlay({children,onClose,label,paused,variant='case'}) {
  const ref=useRef(null)
  useEffect(()=>{
    const dialog=ref.current
    if(!dialog)return
    const previous=document.activeElement
    const overflow=document.body.style.overflow
    document.body.style.overflow='hidden'
    dialog.showModal()
    return()=>{if(dialog.open)dialog.close();document.body.style.overflow=overflow;previous?.focus?.({preventScroll:true})}
  },[])
  return <dialog ref={ref} className={'portfolio-dialog '+variant+(paused?' motion-off':'')} aria-label={label}
    onCancel={e=>{e.preventDefault();onClose()}} onClick={e=>{if(e.target===e.currentTarget)onClose()}}>
    <div className="dialog-inner"><button type="button" className="dialog-close" aria-label="Close dialog" onClick={onClose}>Close <span aria-hidden="true">×</span></button>{children}</div>
  </dialog>
}

function Preview({project,imageSource,small=false}) {
  const src=small?project.image?.mobilePreview:imageSource(project.image,1440,900)
  return <div className={'case-preview '+(small?'mobile-preview':'desktop-preview')}>
    <div className="case-device-top"><span>● ● ●</span><span>{small?'MOBILE / 390 PX':'DESKTOP / PROJECT PREVIEW'}</span></div>
    {src?<img src={src} alt={project.title+(small?' mobile screenshot':' desktop preview')} loading="lazy" decoding="async"/>:<div className="case-no-image"><span aria-hidden="true">↗</span><strong>{project.title}</strong><small>{small?'Mobile capture not yet available':'Preview capture not yet available'}</small></div>}
  </div>
}

export function CaseStudy({project,imageSource,safeLink,onClose,paused}) {
  const href=safeLink(project.link),repo=safeLink(project.repo)
  const tags=Array.isArray(project.tags)?project.tags:[]
  const details=project.slug==='mojito'?[
    ['Project overview','An animated cocktail bar website.'],
    ['Implementation','React handles the interface, GSAP provides animation tooling, and Tailwind CSS supports styling, as documented in the project repository.']
  ]:[['Project overview',project.description||'Explore the published website.']]
  return <Overlay label={project.title+' project details'} onClose={onClose} paused={paused}>
    <div className="case-intro"><p className="eyebrow">PROJECT FILE / SELECTED WORK</p><h2>{project.title}</h2><p>{project.description}</p><div className="tags">{tags.map((tag,i)=><span key={i}>{tag}</span>)}</div></div>
    <div className="case-devices"><Preview project={project} imageSource={imageSource}/><Preview project={project} imageSource={imageSource} small/></div>
    <div className="case-details">{details.map(([title,body])=><div key={title}><p className="eyebrow">{title}</p><p>{body}</p></div>)}</div>
    <div className="case-links">{href&&<a className="button primary" href={href} target="_blank" rel="noopener noreferrer">Explore live website ↗</a>}{repo&&<a className="button secondary" href={repo} target="_blank" rel="noopener noreferrer">View source ↗</a>}<button className="button secondary" onClick={onClose}>Return to portfolio ←</button></div>
  </Overlay>
}

export function CommandPalette({commands,onClose,paused}) {
  const [query,setQuery]=useState('')
  const [active,setActive]=useState(0)
  const results=commands.filter(x=>(x.label+' '+(x.keywords||'')).toLowerCase().includes(query.trim().toLowerCase()))
  const chosen=Math.min(active,Math.max(0,results.length-1))
  function run(command){if(command){onClose();command.action()}}
  return <Overlay label="Quick navigation" onClose={onClose} paused={paused} variant="command">
    <div className="command-head"><p className="eyebrow">DAVE / QUICK NAVIGATION</p><label htmlFor="command-search">Where to?</label><input id="command-search" autoFocus autoComplete="off" placeholder="Search pages, projects, actions…" value={query} onChange={e=>{setQuery(e.target.value);setActive(0)}} onKeyDown={e=>{if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();setActive(i=>Math.max(0,Math.min(results.length-1,i+(e.key==='ArrowDown'?1:-1))))}if(e.key==='Enter'){e.preventDefault();run(results[chosen])}}}/></div>
    <div className="command-results">{results.length?results.map((cmd,i)=><button key={cmd.label} className={i===chosen?'selected':''} type="button" onMouseEnter={()=>setActive(i)} onClick={()=>run(cmd)}><span>{cmd.label}</span><span aria-hidden="true">↗</span></button>):<p>No matching actions.</p>}</div><p className="command-hint">↑ ↓ Select · Enter Open · Esc Close</p>
  </Overlay>
}

export function CopyEmail({email}) {
  const [state,setState]=useState('')
  const address=email.replace(/^mailto:/,'').split('?')[0]
  async function copy(){try{await navigator.clipboard.writeText(address);setState('Email copied')}catch{setState('Could not copy; use the email link instead.')}}
  return <div className="copy-email"><a href={email}>{address}</a><button type="button" className="button secondary" onClick={copy}>Copy email <span aria-hidden="true">⧉</span></button><span role="status">{state}</span></div>
}

export function Services({onInquiry}) {
  const items=[['01','Web development','Responsive websites, landing pages and content-managed experiences.','Website development'],['02','Creative development','Expressive animation, interactive interfaces and memorable digital experiences.','Creative development'],['03','Frontend engineering','Component-driven interfaces built around usability and maintainability.','Frontend engineering'],['04','Website refinement','Improve existing interfaces, responsiveness and perceived performance.','Website refinement']]
  return <div className="service-list">{items.map(([num,title,description,topic])=><article className="service-row" key={num} data-reveal="up"><span className="service-number">{num} /</span><div><h3>{title}</h3><p>{description}</p></div><button className="service-action" type="button" onClick={()=>onInquiry(topic)} aria-label={'Enquire about '+title}>Discuss <span aria-hidden="true">↗</span></button></article>)}</div>
}

// Pointer-driven field; no external assets or continuously running render loop.
export function CreativeLab({paused}) {
  const [mode,setMode]=useState('ripple')
  const [point,setPoint]=useState([.5,.5])
  const [strength,setStrength]=useState(65)
  const [hue,setHue]=useState(220)
  const reduce=useRef(false)
  useEffect(()=>{const media=window.matchMedia('(prefers-reduced-motion: reduce)');const sync=()=>{reduce.current=media.matches};sync();media.addEventListener('change',sync);return()=>media.removeEventListener('change',sync)},[])
  const field=Array.from({length:99},(_,i)=>{
    const x=(i%11)/10,y=Math.floor(i/11)/8,dx=x-point[0],dy=y-point[1],distance=Math.hypot(dx,dy)
    const influence=Math.max(0,1-distance*1.85)*strength/100
    const wave=mode==='ripple'?Math.sin(distance*25)*influence:influence
    return {x:50+x*500+(mode==='lens'?dx*wave*76:0),y:40+y*300+(mode==='ripple'?wave*27:dy*wave*76),r:2.5+influence*9,alpha:.35+influence*.65}
  })
  return <div className="creative-lab" data-reveal="up">
    <div className="lab-toolbar"><span>INTERACTIVE FIELD / 002</span><div role="group" aria-label="Choose field effect">{['ripple','lens'].map(m=><button key={m} type="button" aria-pressed={mode===m} onClick={()=>setMode(m)}>{m}</button>)}</div></div>
    <div className="lab-field" onPointerMove={e=>{if(paused||reduce.current||e.pointerType==='touch')return;const r=e.currentTarget.getBoundingClientRect();setPoint([Math.max(0,Math.min(1,(e.clientX-r.left)/r.width)),Math.max(0,Math.min(1,(e.clientY-r.top)/r.height))])}} onClick={e=>{const r=e.currentTarget.getBoundingClientRect();setPoint([Math.max(0,Math.min(1,(e.clientX-r.left)/r.width)),Math.max(0,Math.min(1,(e.clientY-r.top)/r.height))])}}>
      <svg viewBox="0 0 600 380" role="img" aria-label="Interactive field of points responding to the selected position and effect" style={{color:'hsl('+hue+' 85% 76%)'}}>{field.map((p,i)=><circle key={i} cx={p.x} cy={p.y} r={p.r} fill="currentColor" opacity={p.alpha}/>)}</svg>
      <span>MOVE YOUR POINTER / TAP TO EXPLORE</span>
    </div>
    <div className="lab-controls"><label>Strength <input type="range" min="0" max="100" value={strength} onChange={e=>setStrength(Number(e.target.value))}/><span>{strength}%</span></label><label>Hue <input type="range" min="0" max="360" value={hue} onChange={e=>setHue(Number(e.target.value))}/><span>{hue}°</span></label><label>Horizontal position <input type="range" min="0" max="100" value={Math.round(point[0]*100)} onChange={e=>setPoint([Number(e.target.value)/100,point[1]])}/></label><label>Vertical position <input type="range" min="0" max="100" value={Math.round(point[1]*100)} onChange={e=>setPoint([point[0],Number(e.target.value)/100])}/></label></div>
  </div>
}

export function usePremiumMotion(paused){
  useEffect(()=>{
    const media=window.matchMedia('(prefers-reduced-motion: reduce)')
    const selector='main section:not(#dashboard) .button,.service-action,.footer-display'
    let current=null
    function clear(){if(current){current.style.removeProperty('--magnet-x');current.style.removeProperty('--magnet-y');current=null}}
    function move(e){if(paused||media.matches||e.pointerType!=='mouse'){clear();return}const el=e.target.closest(selector);if(el!==current){clear();current=el}if(!el)return;const r=el.getBoundingClientRect();el.style.setProperty('--magnet-x',Math.max(-6,Math.min(6,(e.clientX-r.left-r.width/2)*.09))+'px');el.style.setProperty('--magnet-y',Math.max(-6,Math.min(6,(e.clientY-r.top-r.height/2)*.14))+'px')}
    document.addEventListener('pointermove',move,{passive:true});document.addEventListener('pointerout',clear);media.addEventListener('change',clear)
    return()=>{clear();document.removeEventListener('pointermove',move);document.removeEventListener('pointerout',clear);media.removeEventListener('change',clear)}
  },[paused])
}
