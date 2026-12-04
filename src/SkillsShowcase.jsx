import { FaHtml5, FaCss3Alt, FaJs, FaReact, FaNodeJs, FaGitAlt, FaWordpress, FaCode, FaDatabase, FaPython } from 'react-icons/fa'
import { SiSolidity, SiTypescript, SiTailwindcss, SiNextdotjs, SiSanity, SiFigma } from 'react-icons/si'

const icons = [
  [/html/i,FaHtml5,'#f18b65'],[/css3?|stylesheet/i,FaCss3Alt,'#80b8ff'],[/tailwind/i,SiTailwindcss,'#74e4e9'],
  [/typescript|^ts$/i,SiTypescript,'#8ebdff'],[/javascript|^js$/i,FaJs,'#f3dd79'],
  [/next/i,SiNextdotjs,'#e7e9f0'],[/react/i,FaReact,'#88daff'],[/node/i,FaNodeJs,'#a0d19a'],
  [/solidity/i,SiSolidity,'#c0b7ef'],[/sanity/i,SiSanity,'#ff9d8c'],[/figma/i,SiFigma,'#d7a4ff'],
  [/wordpress/i,FaWordpress,'#8ed1f1'],[/git/i,FaGitAlt,'#ff9b7d'],[/sql|mongo|database/i,FaDatabase,'#a0d19a'],[/python/i,FaPython,'#ffd882']
]
export function SkillsShowcase({items}) {
  return <div className="skills-showcase" aria-label="Technical skills">
    {items.map((item,i)=>{
      const [ , Icon, tone ] = icons.find(([pattern])=>pattern.test([item.title,item.icon].filter(Boolean).join(' '))) || [null,FaCode,'#b6c8ff']
      const hasLevel=typeof item.level==='number' && Number.isFinite(item.level)
      const level=hasLevel?Math.max(0,Math.min(100,item.level)):0
      return <article key={item._key||i} className="skill-tile" data-reveal="up" data-hover-panel style={{'--skill-tone':tone,'--reveal-delay':Math.min(i%4,3)*85+'ms'}}>
        <div className="skill-tile-top"><span>STACK / {String(i+1).padStart(2,'0')}</span><span aria-hidden="true">✳</span></div>
        <div className="skill-emblem" aria-hidden="true"><Icon /></div>
        <div className="skill-tile-bottom"><h3>{item.title}</h3>{hasLevel&&<span className="skill-value">{level}%</span>}</div>
        {hasLevel&&<div className="skill-track" role="meter" aria-label={item.title+' self-rated proficiency'} aria-valuemin={0} aria-valuemax={100} aria-valuenow={level}><i style={{'--skill-level':level+'%'}}/></div>}
      </article>
    })}
  </div>
}
