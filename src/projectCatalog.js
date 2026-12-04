import screenshots from './projectScreenshots.json'

const featured = [
  {slug:'mojito',title:'Mojito Bar',link:'https://mojito-bar.vercel.app/',repo:'https://github.com/Davelong2509/mojito_bar',description:'An animated cocktail bar website built with React, GSAP and Tailwind CSS.',tags:['React','GSAP','Tailwind CSS'], aliases:['mojito','mojito bar','mojito_bar']},
  {slug:'cityhamlets',title:'City Hamlets',link:'https://cityhamlets.com/',description:'Explore the City Hamlets website.',tags:['Website'],aliases:['city hamlets','cityhamlets']},
  {slug:'becksquare',title:'Becksquare',link:'https://becksquare.co.uk/',description:'Explore the Becksquare website.',tags:['Website'],aliases:['beck square','becksquare']},
  {slug:'savvysphere',title:'SavvySphere Group',link:'https://savvyspheregroup.com/',description:'Explore the SavvySphere Group website.',tags:['Website'],aliases:['savvy sphere group','savvysphere group','savvyspheregroup']},
  {slug:'cityandbeyond',title:'City and Beyond',link:'https://cityandbeyond.co.uk/',description:'A website for career opportunities, recruitment, education and training services.',tags:['Website'],aliases:['city and beyond','cityandbeyond']}
]

const norm = value => String(value||'').toLowerCase().replace(/[^a-z0-9]/g,'')
const host = value => {try{return new URL(value).hostname.toLowerCase().replace(/^www\./,'')}catch{return ''}}
export function mergeProjects(cms) {
  const consumed = new Set()
  const selected = featured.map(project=>{
    const index=cms.findIndex((p,i)=>!consumed.has(i)&&(host(p.link)===host(project.link)||project.aliases.some(alias=>norm(alias)===norm(p.title))))
    const existing=index>=0?cms[index]:{}
    if(index>=0)consumed.add(index)
    const capture=screenshots[project.slug]
    const desktop=typeof capture==='string'?capture:capture?.desktop
    const mobile=typeof capture==='object'?capture?.mobile:undefined
    const image=desktop||mobile?{...existing.image,localPreview:desktop,mobilePreview:mobile}:existing.image
    return {...project,...existing,_key:existing._key||project.slug,title:existing.title||project.title,description:existing.description||project.description,link:project.link,repo:project.repo, tags:Array.isArray(existing.tags)&&existing.tags.length?existing.tags:project.tags,image}
  })
  return [...selected,...cms.filter((_,i)=>!consumed.has(i))]
}

// Used only when the existing CMS is temporarily unavailable.
// These technologies appear in the original portfolio source; no invented proficiency scores.
export const fallbackSkills = [
  {title:'HTML5',icon:'html5'}, {title:'CSS3',icon:'css3'}, {title:'JavaScript',icon:'js'},
  {title:'React',icon:'react'}, {title:'Solidity',icon:'solidity'}
]
