import { useEffect, useRef, useState } from 'react'

const direction = {
  mojito: {tone:'#d4e3a3',shade:'#253229',category:'Motion-led experience'},
  cityhamlets: {tone:'#e8cba6',shade:'#302c27',category:'Website'},
  savvysphere: {tone:'#c9c4ff',shade:'#292943',category:'Website'},
  cityandbeyond: {tone:'#b7d9f5',shade:'#1d3042',category:'Website'}
}

export default function OpeningSequence({projects,imageSource,name,title,description,onCase,paused,cv,github}) {
  const featured=projects.filter(p=>p.image?.localPreview).slice(0,4)
  const [selected,setSelected]=useState(0)
  const [dragging,setDragging]=useState(false)
  const stageRef=useRef(null)
  const touch=useRef(null)
  const index=Math.min(selected,Math.max(0,featured.length-1))
  const active=featured[index]
  const palette=direction[active?.slug]||{tone:'#c7d3ff',shade:'#202940',category:'Selected work'}
  const change=delta=>setSelected(i=>(i+delta+featured.length)%Math.max(featured.length,1))
  useEffect(()=>{
    const el=stageRef.current
    if(!el)return
    const reduce=window.matchMedia('(prefers-reduced-motion: reduce)')
    let raf=0, x=0,y=0
    function update(){raf=0;el.style.setProperty('--stage-x',x+'px');el.style.setProperty('--stage-y',y+'px')}
    function move(e){
      if(paused||reduce.matches||e.pointerType==='touch')return
      const r=el.getBoundingClientRect()
      x=(e.clientX-r.left-r.width/2)/Math.max(r.width,1)*20
      y=(e.clientY-r.top-r.height/2)/Math.max(r.height,1)*12
      if(!raf)raf=requestAnimationFrame(update)
    }
    function reset(){x=0;y=0;if(!raf)raf=requestAnimationFrame(update)}
    el.addEventListener('pointermove',move,{passive:true})
    el.addEventListener('pointerleave',reset)
    reset()
    return()=>{el.removeEventListener('pointermove',move);el.removeEventListener('pointerleave',reset);cancelAnimationFrame(raf)}
  },[paused])
  return <section id="dashboard" className="opening-sequence" style={{'--opening-tone':palette.tone,'--opening-shade':palette.shade}}>
    <div className="opening-mast shell">
      <div className="opening-identity"><span className="opening-dot"/><span>{name} / {title}</span></div>
      <span className="opening-index">PORTFOLIO / {new Date().getFullYear()}</span>
      <a href="#contact" className="opening-contact">Start a conversation <span aria-hidden="true">↗</span></a>
    </div>
    <div className="opening-title shell">
      <h1><span>Made for</span> <em>the experience.</em></h1>
      <p>Design that communicates.<br/>Code that brings it to life.</p>
    </div>
    <div className="opening-gallery shell" ref={stageRef} data-dragging={dragging}
      onPointerDown={e=>{if(e.pointerType==='touch')touch.current={x:e.clientX,y:e.clientY};else if(e.pointerType==='mouse'&&e.target.closest('.opening-card')){touch.current={x:e.clientX,y:e.clientY};setDragging(true)}}}
      onPointerUp={e=>{const start=touch.current;touch.current=null;setDragging(false);if(!start)return;const dx=e.clientX-start.x,dy=e.clientY-start.y;if(Math.abs(dx)>65&&Math.abs(dx)>Math.abs(dy)*1.5)change(dx<0?1:-1)}}
      onPointerCancel={()=>{touch.current=null;setDragging(false)}} onPointerLeave={()=>{touch.current=null;setDragging(false)}}>
      <div className="opening-grid" aria-hidden="true"/>
      <div className="opening-depth" aria-hidden="true"/>
      <div className="opening-gallery-label"><span>SELECTED PROJECTS</span><span>FIG. {String(index+1).padStart(2,'0')} / {String(featured.length).padStart(2,'0')}</span></div>
      {featured.length?<div className="opening-deck">
        {featured.map((project,i)=>{
          let delta=i-index
          if(delta>featured.length/2)delta-=featured.length
          if(delta < -featured.length/2)delta+=featured.length
          const isActive=i===index
          const src=imageSource(project.image,1440,900)
          return <div className={'opening-card '+(isActive?'active':'')} key={project._key||project.slug} style={{'--position':delta,'--distance':Math.abs(delta),'--layer':10-Math.abs(delta)}} aria-hidden={!isActive}>
            <div className="opening-card-top"><span><i/><i/><i/></span><span>{project.title}</span><span>↗</span></div>
            <img src={src} alt={isActive?project.title+' website homepage':''} width="1440" height="900" loading={i===0?'eager':'lazy'} fetchPriority={i===0?'high':'auto'} draggable="false"/>
          </div>
        })}
      </div>:<div className="opening-empty"><span>SELECTED WORK</span><a href="#projects">Explore the project archive ↗</a></div>}
      {active?.image?.mobilePreview&&<div className="opening-phone" key={active.slug}><div className="opening-phone-camera"/><img src={active.image.mobilePreview} alt={active.title+' mobile homepage'} width="390" height="844" loading="lazy" draggable="false"/></div>}
      <div className="opening-gallery-footer"><span>REAL PROJECTS / REAL INTERFACES</span><span>SWIPE OR USE THE INDEX BELOW</span></div>
    </div>
    <div className="opening-console shell">
      <div className="opening-project-meta" aria-live="polite"><span className="opening-index">{palette.category}</span><h2>{active?.title||'Selected work'}</h2></div>
      <div className="opening-controls" role="group" aria-label="Choose featured project">
        <button type="button" className="opening-step" onClick={()=>change(-1)} disabled={featured.length<2} aria-label="Previous featured project">←</button>
        {featured.map((p,i)=><button type="button" className="opening-tab" key={p._key||p.slug} aria-label={'Feature '+p.title} aria-pressed={i===index} onClick={()=>setSelected(i)}><span>{String(i+1).padStart(2,'0')}</span><i/></button>)}
        <button type="button" className="opening-step" onClick={()=>change(1)} disabled={featured.length<2} aria-label="Next featured project">→</button>
      </div>
      {active?<button type="button" className="opening-case" onClick={()=>onCase(active)}>Explore project <span aria-hidden="true">↗</span></button>:<a className="opening-case" href="#projects">Explore work ↗</a>}
    </div>
    <div className="opening-bottom shell"><p>{description}</p><div>{cv?<a href={cv} target="_blank" rel="noopener noreferrer">Résumé ↗</a>:<a href={github} target="_blank" rel="noopener noreferrer">GitHub ↗</a>}<a href="#intent" className="opening-scroll">Continue exploring <span aria-hidden="true">↓</span></a></div></div>
  </section>
}
