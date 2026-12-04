import { useEffect, useRef, useState } from 'react'
import screenshots from './projectScreenshots.json'
import './brand-intro.css'

const shots=Object.values(screenshots).map(s=>typeof s==='string'?s:s?.desktop).filter(Boolean).slice(0,4)
const duration=2900
function shouldPlay(){
  if(typeof window==='undefined')return false
  if(window.matchMedia('(prefers-reduced-motion: reduce)').matches)return false
  return !window.location.hash || window.location.hash==='#dashboard'
}

export default function BrandIntro({children}){
  const [playing,setPlaying]=useState(shouldPlay)
  const skipRef=useRef(null)
  const siteRef=useRef(null)
  const skipped=useRef(false)
  function finish(manual=false){skipped.current=manual;setPlaying(false)}
  useEffect(()=>{
    if(!playing)return
    const body=document.body
    const previous=body.style.overflow
    body.style.overflow='hidden'
    const media=window.matchMedia('(prefers-reduced-motion: reduce)')
    const timer=window.setTimeout(()=>setPlaying(false),duration)
    const key=e=>{if(e.key==='Escape'){e.preventDefault();skipped.current=true;setPlaying(false)}}
    const reduce=e=>{if(e.matches)setPlaying(false)}
    window.addEventListener('keydown',key)
    media.addEventListener('change',reduce)
    skipRef.current?.focus({preventScroll:true})
    return()=>{window.clearTimeout(timer);window.removeEventListener('keydown',key);media.removeEventListener('change',reduce);body.style.overflow=previous}
  },[playing])
  useEffect(()=>{
    if(!playing&&skipped.current){siteRef.current?.querySelector('.wordmark')?.focus({preventScroll:true});skipped.current=false}
  },[playing])
  return <>
    <div ref={siteRef} className={playing?'site-under-intro':'site-revealed'} inert={playing?true:undefined}>{children}</div>
    {playing&&<div className="brand-intro" role="dialog" aria-modal="true" aria-label="Dave.codes opening sequence">
      <div className="intro-film" aria-hidden="true">
        {shots.map((src,i)=><div className="intro-film-frame" key={src} style={{'--frame-delay':i*390+'ms',backgroundImage:'url("'+src+'")'}}/>)}
      </div>
      <div className="intro-grain" aria-hidden="true"/>
      <div className="intro-edge" aria-hidden="true"><span>DAVE.CODES / IDENT</span><span>DESIGN — CODE — INTERACTION</span></div>
      <div className="intro-lockup" aria-hidden="true">
        <svg className="intro-wordmark" viewBox="0 0 1200 300" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <clipPath id="dave-intro-glyphs"><text x="600" y="223" textAnchor="middle" textLength="1080" lengthAdjust="spacingAndGlyphs" className="intro-svg-type">DAVE.CODES</text></clipPath>
            <linearGradient id="dave-intro-ink" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#f0f4ff"/><stop offset="1" stopColor="#92a4c7"/></linearGradient>
          </defs>
          <g clipPath="url(#dave-intro-glyphs)">
            <rect width="1200" height="300" fill="url(#dave-intro-ink)"/>
            {shots.map((src,i)=><image key={src} className="intro-glyph-frame" style={{'--frame-delay':i*390+'ms'}} href={src} x="0" y="-180" width="1200" height="660" preserveAspectRatio="xMidYMid slice"/>)}
            <rect width="1200" height="300" fill="#171e30" opacity=".2"/>
            <rect className="intro-solid" width="1200" height="300" fill="#f2f0eb"/>
          </g>
          <text x="600" y="223" textAnchor="middle" textLength="1080" lengthAdjust="spacingAndGlyphs" className="intro-svg-type intro-outline" fill="none" stroke="#e5eaff" strokeWidth="1.5">DAVE.CODES</text>
          <path className="intro-rule" d="M60 247H1140" stroke="#b6c8ff" strokeWidth="2"/>
        </svg>
        <div className="intro-tagline">INDEPENDENT CREATIVE DEVELOPER</div>
      </div>
      <div className="intro-bottom"><span aria-hidden="true">A DIGITAL PORTFOLIO</span><button type="button" ref={skipRef} onClick={()=>finish(true)}>Skip intro <span aria-hidden="true">↗</span></button></div>
    </div>}
  </>
}
