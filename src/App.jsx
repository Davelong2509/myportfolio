import { useEffect, useMemo, useState } from 'react'
import { mergeProjects, fallbackSkills } from './projectCatalog'
import { SkillsShowcase } from './SkillsShowcase'
import { CaseStudy, CommandPalette, CopyEmail, Services, CreativeLab, usePremiumMotion } from './PortfolioExtras'
import { client, urlFor } from './client'
import { SignatureScene } from './Experience'
import { useJourney, ChapterRail, ProjectJourney, MotionStudy, ProjectPrelude, Voices } from './Journey'

const query = `{
  "hero": *[_type == "hero"][0]{name,title,headline,subheading,description,contactInfo[]{_key,title,href},techStack[]{_key,name,level},cvFile{asset->{url}},ctaText,ctaLink,stats[]{_key,title,value,unit}},
  "about": *[_type == "about"][0]{title,subtitle,description,cta,ctaLink,image},
  "work": *[_type == "projects"][0]{title,description,projectsList[]{_key,title,description,image,tags,link}},
  "skills": *[_type == "skills"][0]{title,description,skillsList[]{_key,title,icon,level}},
  "testimonials": *[_type == "testimonials"][0]{title,description,testimonialsList[]{_key,quote,author,role,company}},
  "contact": *[_type == "contact"][0]{title,description,socialLinks[]{_key,name,link,ariaLabel},formspreeEndpoint},
  "footer": *[_type == "footer"][0]{socialLinks[]{_key,name,link,ariaLabel},legalLinks[]{_key,name,link,ariaLabel}}
}`

const github = 'https://github.com/Davelong2509'
// Reuse the existing public Formspree endpoint from the original Contact component.
const originalContactEndpoint = "https://formspree.io/f/mwpolkno"
const originalContactEmail = "mailto:davidetalong@gmail.com"
const nav = [['projects', 'Work'], ['about', 'About'], ['skills', 'Skills'], ['lab', 'Lab'], ['services', 'Services'], ['contact', 'Contact']]
const list = (value) => Array.isArray(value) ? value.filter(Boolean) : []

function safeLink(value) {
  if (typeof value !== 'string') return undefined
  const link = value.trim()
  if (/^#[a-z][\w-]*$/i.test(link) || /^\/(?![\/\\])[^\\]*$/.test(link)) return link
  try {
    const parsed = new URL(link)
    return ['https:', 'http:', 'mailto:', 'tel:'].includes(parsed.protocol) ? parsed.href : undefined
  } catch { return undefined }
}

function imageSource(source, width, height) {
  if (source?.localPreview) return source.localPreview
  if (!source?.asset) return undefined
  try { return urlFor(source).width(width).height(height).fit('crop').auto('format').url() }
  catch { return undefined }
}

// Extract text without injecting CMS HTML into the rendered page.
function plainText(value) {
  if (typeof value !== 'string') return ''
  const doc = new DOMParser().parseFromString(value, 'text/html')
  doc.querySelectorAll('script,style,template').forEach((node) => node.remove())
  return doc.body.textContent || ''
}

function SectionHeading({ index, label, title, description }) {
  return <header className="section-heading" data-choreograph data-reveal="up">
    <p className="eyebrow"><span>{index}</span> / {label}</p>
    <h2>{title}</h2>
    {description && <p className="section-description">{description}</p>}
  </header>
}

function Links({ items }) {
  return <div className="social-links">{list(items).map((item, i) => {
    const href = safeLink(item.link)
    return href && <a key={item._key || i} href={href} aria-label={item.ariaLabel || item.name}
      target={/^https?:/i.test(href) ? '_blank' : undefined} rel="noopener noreferrer">{item.name || 'Link'} <span aria-hidden="true">↗</span></a>
  })}</div>
}

function ContactForm({ endpoint }) {
  const [status, setStatus] = useState({ type: '', message: '' })
  const [sending, setSending] = useState(false)
  // Prefer the same CMS-configured endpoint as the original website.
  // Missing or invalid CMS settings must not remove the working contact form.
  const configured = safeLink(endpoint)
  const action = configured?.startsWith('https:') ? configured : originalContactEndpoint
  async function submit(event) {
    event.preventDefault()
    if (sending) return
    const form = event.currentTarget
    const body = Object.fromEntries(new FormData(form))
    if (!body.name.trim() || !body.email.trim() || !body.message.trim()) {
      setStatus({ type: 'error', message: 'Please enter your name, email and message.' })
      return
    }
    if (!/\S+@\S+\.\S+/.test(body.email.trim())) {
      setStatus({ type: 'error', message: 'Please enter a valid email address.' })
      return
    }
    setSending(true)
    setStatus({ type: '', message: '' })
    try {
      const response = await fetch(action, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(body) })
      if (!response.ok) throw new Error('Submission failed')
      form.reset()
      setStatus({ type: 'success', message: 'Thanks for reaching out. Your message has been sent!' })
    } catch {
      setStatus({ type: 'error', message: 'Your message could not be sent. Please try again or use a contact link.' })
    } finally { setSending(false) }
  }
  return <form className="contact-form" onSubmit={submit}>
    <div className="form-row">
      <label htmlFor="name">Your name<input id="name" name="name" autoComplete="name" placeholder="Jane Doe" required maxLength={120} /></label>
      <label htmlFor="email">Email address<input id="email" name="email" type="email" autoComplete="email" placeholder="jane@example.com" required /></label>
    </div>
    <label htmlFor="message">What are you working on?<textarea id="message" name="message" placeholder="Tell me a little about your project..." rows={5} required maxLength={5000} /></label>
    <button className="button primary" type="submit" disabled={sending}>{sending ? 'Sending…' : 'Send message'} <span aria-hidden="true">↗</span></button>
    <p className={'form-status ' + status.type} role="status" aria-live="polite">{status.message}</p>
  </form>
}

export default function App() {
  const [data, setData] = useState({})
  const [loadState, setLoadState] = useState('loading')
  const [attempt, setAttempt] = useState(0)
  const [menuOpen, setMenuOpen] = useState(false)
  const [filter, setFilter] = useState('')
  const [motionPaused,setMotionPaused] = useState(false)
  const chapter = useJourney(loadState + ':' + filter, motionPaused)
  const [overlay,setOverlay]=useState(null)
  usePremiumMotion(motionPaused)
  useEffect(()=>{function key(event){if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='k'){event.preventDefault();setOverlay(current=>current?.type==='command'?null:{type:'command'})}}window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key)},[])
  useEffect(() => {
    let active = true
    client.fetch(query).then((result) => {
      if (active) { setData(result || {}); setLoadState('ready') }
    }).catch(() => { if (active) setLoadState('error') })
    return () => { active = false }
  }, [attempt])

  const hero = data.hero || {}, about = data.about || {}, work = data.work || {}
  const skills = data.skills || {}, testimonials = data.testimonials || {}
  const contact = data.contact || {}, footer = data.footer || {}
  const projects = useMemo(() => mergeProjects(list(work.projectsList)), [work.projectsList])
  const tags = [...new Set(projects.flatMap((project) => list(project.tags)).filter((tag) => typeof tag === 'string'))]
  const shown = useMemo(() => filter ? projects.filter((project) => list(project.tags).includes(filter)) : projects, [filter, projects])
  const tech = list(hero.techStack)
  const skillItems = list(skills.skillsList).length ? list(skills.skillsList) : tech.length ? tech.map((item) => ({ title: item.name, level: item.level, icon: item.name })) : fallbackSkills
  const portrait = imageSource(about.image, 720, 820)
  const cv = safeLink(hero.cvFile?.asset?.url)
  const name = hero.name || 'Dave'
  const title = hero.title || 'Frontend developer'
  const contactLinks = list(contact.socialLinks)
  const aboutParagraphs = list(about.description).map(plainText).filter(Boolean)
  const heroContacts = list(hero.contactInfo)
  const stats = list(hero.stats)
  const email = contactLinks.map(item=>safeLink(item.link)).find(link=>link?.startsWith('mailto:')) || originalContactEmail
  const jump=id=>{window.location.hash=id;setMenuOpen(false)}
  const openCase=project=>setOverlay({type:'case',project})
  const inquire=topic=>{jump('contact-form-start');const message=document.getElementById('message');if(message&&!message.value.trim())message.value='I’m interested in '+topic.toLowerCase()+'. ';message?.focus({preventScroll:true})}
  const commands=[...nav.map(([id,label])=>({label:label==='Work'?'Explore projects':label,action:()=>jump(id)})),{label:'Start a project',keywords:'contact email hire',action:()=>jump('contact-form-start')},...(cv?[{label:'View résumé',keywords:'cv download',action:()=>window.open(cv,'_blank','noopener,noreferrer')}]:[]),{label:'Visit GitHub',action:()=>window.open(github,'_blank','noopener,noreferrer')},...projects.map(project=>({label:'Project: '+project.title,keywords:list(project.tags).join(' '),action:()=>openCase(project)}))]

  return <div className="portfolio experience signal journey">
    <div className="page-progress" aria-hidden="true" />
    <ChapterRail active={chapter} hasTestimonials={list(testimonials.testimonialsList).length>0} paused={motionPaused} onToggle={()=>setMotionPaused(p=>!p)} />
    <a href="#main-content" className="skip-link">Skip to content</a>
    <header className="site-header">
      <div className="shell nav-inner">
        <a className="wordmark" href="#dashboard" aria-label="Dave codes home"><span className="logo-mark" aria-hidden="true">D</span> DAVE<span className="accent">.CODES</span></a>
        <button type="button" className="menu-toggle" aria-controls="main-nav" aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? 'Close' : 'Menu'} <span aria-hidden="true">{menuOpen ? '×' : '☰'}</span></button>
        <nav id="main-nav" className={menuOpen ? 'nav-links open' : 'nav-links'} aria-label="Main navigation" onKeyDown={(e) => { if (e.key === 'Escape') { setMenuOpen(false); document.querySelector('.menu-toggle')?.focus() } }}>
          {nav.map(([id, label]) => <a key={id} href={'#' + id} aria-current={chapter===id?'location':undefined} onClick={() => setMenuOpen(false)}>{label}</a>)}
          <button type="button" className="quick-command" onClick={()=>{setMenuOpen(false);setOverlay({type:'command'})}} aria-label="Open quick navigation">Search <kbd>⌘ / Ctrl K</kbd></button>
          <button className="mobile-motion" type="button" aria-pressed={motionPaused} onClick={()=>setMotionPaused(p=>!p)}>{motionPaused?'Enable motion':'Pause motion'}</button>
          <a className="nav-cta" href={cv || github} target="_blank" rel="noopener noreferrer" onClick={() => setMenuOpen(false)}>{cv ? 'Résumé' : 'GitHub'} ↗</a>
        </nav>
      </div>
    </header>
    <main id="main-content">
      <section id="dashboard" className="hero signal-hero poster-hero">
        <div className="hero-stage">
          <div className="poster-stage">
            <SignatureScene motionOff={motionPaused} />
            <div className="poster-atmosphere" aria-hidden="true"><div className="poster-orbit orbit-one"/><div className="poster-orbit orbit-two"/><div className="poster-axis"/></div>
            <div className="shell poster-artboard">
              <div className="poster-masthead">
                <div><span className="poster-index">DAVE.CODES / {new Date().getFullYear()}</span><span className="poster-role">{name} — {title}</span></div>
                <div className="poster-edition"><span className="poster-signal"/><span>DESIGN / CODE / INTERACTION</span></div>
              </div>
              <h1 className="poster-title"><span className="poster-word poster-first"><span>Beyond</span></span><span className="poster-word poster-last"><span>the <em>screen.</em></span></span></h1>
              <div className="poster-side-note note-left" aria-hidden="true"><span>01 / FORM</span><span>AN EXPLORATION IN DEPTH</span></div>
              <div className="poster-side-note note-right" aria-hidden="true"><span>02 / FUNCTION</span><span>BUILT TO BE EXPERIENCED</span></div>
              <span className="poster-corner corner-tl" aria-hidden="true"/><span className="poster-corner corner-br" aria-hidden="true"/>
            </div>
          </div>
          <div className="shell poster-strip">
            <div className="poster-summary"><span className="poster-index">INDEPENDENT CREATIVE DEVELOPER</span><p>{hero.description || hero.headline || 'Building digital experiences where thoughtful design meets precise engineering.'}</p></div>
            <div className="poster-inquiry"><a href="#contact">Have something in mind? <span aria-hidden="true">↗</span></a>{cv ? <a href={cv} target="_blank" rel="noopener noreferrer">Résumé ↗</a> : <a href={github} target="_blank" rel="noopener noreferrer">GitHub ↗</a>}{hero.ctaText && safeLink(hero.ctaLink) && !['#projects','#contact'].includes(hero.ctaLink) && <a href={safeLink(hero.ctaLink)}>{hero.ctaText} ↗</a>}</div>
            <a className="poster-enter" href="#projects"><span>Explore selected work<small>SCROLL TO DISCOVER</small></span><span className="poster-enter-arrow" aria-hidden="true">↘</span></a>
          </div>
        </div>
      </section>
      <section id="intent" className="shell interlude" aria-label="Introduction" data-choreograph>
        <p className="eyebrow"><span>00</span> / THE INTENT</p>
        <div className="interlude-copy" data-reveal="up"><h2 className="kinetic-statement"><span>Not just how</span><span>it looks.</span><em>How it lives.</em></h2><div><p>{hero.headline || 'The web is a living medium. I approach every project as a chance to make the interface more intuitive, expressive and human.'}</p><div className="hero-profile">{heroContacts.map((item, i) => <span key={item._key || i}>{safeLink(item.href) ? <a href={safeLink(item.href)}>{item.title} ↗</a> : item.title}</span>)}</div></div></div>
        {stats.length > 0 && <div className="stats">{stats.map((stat, i) => <div key={stat._key || i}><strong>{stat.value}<small> {stat.unit}</small></strong><span>{stat.title}</span></div>)}</div>}
      </section>
      {loadState === 'error' && <div className="shell"><p className="notice" role="status">Some portfolio content is temporarily unavailable. <button className="text-link" onClick={() => { setLoadState('loading'); setAttempt((n) => n + 1) }}>Retry loading</button></p></div>}
      <div className="shell"><ProjectPrelude projects={projects} imageSource={imageSource} /></div>
      <section id="projects" className="section shell exhibition" data-choreograph>
        <SectionHeading index="01" label="Selected work" title="The work." description={work.description || 'A selection of projects, experiments and digital experiences.'} />
        {tags.length > 0 && <div className="filters" aria-label="Filter projects">{['', ...tags].map((tag) => <button type="button" key={tag} aria-pressed={filter === tag} className={filter === tag ? 'active' : ''} onClick={() => setFilter(tag)}>{tag || 'All projects'}</button>)}</div>}
        <ProjectJourney key={filter || 'all'} projects={shown} imageSource={imageSource} safeLink={safeLink} paused={motionPaused} onCase={openCase} />
        {!shown.length && <div className="empty-state"><p>{loadState === 'loading' ? 'Loading selected work…' : 'Explore my repositories for more of my work.'}</p><a className="text-link" href={github}>View GitHub ↗</a></div>}
      </section>
      <section id="about" className="section shell" data-choreograph>
        <div className="chapter-transition" aria-hidden="true"><span>02 / THE HUMAN</span><span>BEHIND THE PIXELS.</span><span>↘</span></div>
        <SectionHeading index="02" label="About me" title="Behind the interface." />
        <div className="about-grid" data-choreograph><div className="portrait" data-reveal="left">{portrait ? <img src={portrait} alt={name + ', ' + title} width="720" height="820" loading="lazy" decoding="async" /> : <span aria-hidden="true">D.</span>}<div className="portrait-label">{name} <span>{title}</span></div></div>
          <div className="about-copy" data-reveal="right"><h3>{about.subtitle || 'Design-minded. Detail-oriented.'}</h3>{aboutParagraphs.length ? aboutParagraphs.map((p, i) => <p key={i}>{p}</p>) : <p>I enjoy creating clean, functional interfaces and turning ideas into engaging experiences on the web.</p>}
          {safeLink(about.ctaLink) && about.cta ? <a className="button secondary" href={safeLink(about.ctaLink)}>{about.cta} ↗</a> : <a className="button secondary" href="#contact">Let's connect ↗</a>}</div></div>
      </section>
      <section id="skills" className="section shell" data-choreograph>
        <SectionHeading index="03" label="The craft / Skills" title={skills.title || "Skills & technologies."} description={skills.description || "The tools I use to build responsive, expressive digital experiences."} />
        <SkillsShowcase items={skillItems} />
      </section>
      <section id="lab" className="section shell lab-section" data-choreograph>
        <SectionHeading index="04" label="Creative laboratory" title="Made to be explored." description="Original interactive studies in motion, timing and responsive geometry. Move, tap or experiment with the controls." />
        <CreativeLab paused={motionPaused} />
        <div className="skill-lab"><p className="toolkit-label">INTERACTION / TIMING STUDY</p><MotionStudy paused={motionPaused} /></div>
      </section>
      <section id="services" className="section shell service-section" data-choreograph>
        <SectionHeading index="05" label="Ways to collaborate" title="What I can build." description="From a new website to the details that make an interface feel alive." />
        <Services onInquiry={inquire} />
      </section>
      {list(testimonials.testimonialsList).length > 0 && <section id="testimonials" className="section shell" data-choreograph>
        <SectionHeading index="06" label="Kind words" title={testimonials.title || 'What people say.'} description={testimonials.description} />
        <Voices items={list(testimonials.testimonialsList)} paused={motionPaused} />
      </section>}
      <section id="contact" className="section shell contact-section" data-choreograph>
        <div className="finale-art" aria-hidden="true"><div/><div/><div/><span>↗</span></div>
        <SectionHeading index={list(testimonials.testimonialsList).length ? '07' : '06'} label="Get in touch" title="Let’s make it matter." description={contact.description || 'Have a project in mind? I would love to hear about it.'} />
        <a href="#contact-form-start" className="finale-link" data-reveal="up">Start something <span aria-hidden="true">↗</span></a>
        <div id="contact-form-start" className="contact-grid" data-choreograph data-reveal="up"><div className="contact-info"><h3>Start a conversation.</h3><p>Connect with me online or send a message.</p><Links items={contactLinks.length ? contactLinks : [{ name: 'Email', link: originalContactEmail }, { name: 'GitHub', link: github }]} /><CopyEmail email={email} /></div><ContactForm endpoint={contact.formspreeEndpoint} /></div>
      </section>
    </main>
    <footer className="site-footer"><div className="shell footer-display" aria-hidden="true">DAVE<span>.CODES</span></div><div className="shell footer-inner"><div><a className="wordmark" href="#dashboard"><span className="logo-mark">D.</span> dave<span className="accent">.codes</span></a><p>© {new Date().getFullYear()} {name}. All rights reserved.</p></div><Links items={footer.socialLinks} /><Links items={footer.legalLinks} /><a className="text-link" href="#dashboard">Back to top ↑</a></div></footer>
    {overlay?.type==='case'&&<CaseStudy key={overlay.project._key||overlay.project.title} project={overlay.project} imageSource={imageSource} safeLink={safeLink} onClose={()=>setOverlay(null)} paused={motionPaused}/>}
    {overlay?.type==='command'&&<CommandPalette commands={commands} onClose={()=>setOverlay(null)} paused={motionPaused}/>}
  </div>
}
