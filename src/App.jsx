import { useEffect, useState } from 'react'
import { client, urlFor } from './client'
import { SignatureScene, useExperienceMotion } from './Experience'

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
const nav = [['projects', 'Work'], ['about', 'About'], ['skills', 'Skills'], ['contact', 'Contact']]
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
  return <header className="section-heading">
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
  const action = safeLink(endpoint)
  if (!action?.startsWith('https:')) return <div className="contact-empty"><p>Find me on GitHub or use the contact links here to get in touch.</p><a className="button primary" href={github}>GitHub <span aria-hidden="true">↗</span></a></div>
  async function submit(event) {
    event.preventDefault()
    if (sending) return
    const form = event.currentTarget
    const body = Object.fromEntries(new FormData(form))
    if (!body.name.trim() || !body.message.trim()) {
      setStatus({ type: 'error', message: 'Please enter your name and a message.' })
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
  useExperienceMotion(loadState + ':' + filter)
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
  const projects = list(work.projectsList)
  const tags = [...new Set(projects.flatMap((project) => list(project.tags)).filter((tag) => typeof tag === 'string'))]
  const shown = filter ? projects.filter((project) => list(project.tags).includes(filter)) : projects
  const tech = list(hero.techStack)
  const skillItems = list(skills.skillsList).length ? list(skills.skillsList) : tech.map((item) => ({ title: item.name, level: item.level }))
  const portrait = imageSource(about.image, 720, 820)
  const cv = safeLink(hero.cvFile?.asset?.url)
  const name = hero.name || 'Dave'
  const title = hero.title || 'Frontend developer'
  const contactLinks = list(contact.socialLinks)
  const aboutParagraphs = list(about.description).map(plainText).filter(Boolean)
  const heroContacts = list(hero.contactInfo)
  const stats = list(hero.stats)

  return <div className="portfolio experience signal">
    <div className="page-progress" aria-hidden="true" />
    <a href="#main-content" className="skip-link">Skip to content</a>
    <header className="site-header">
      <div className="shell nav-inner">
        <a className="wordmark" href="#dashboard" aria-label="Dave codes home"><span className="logo-mark" aria-hidden="true">D</span> DAVE<span className="accent">.CODES</span></a>
        <button type="button" className="menu-toggle" aria-controls="main-nav" aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? 'Close' : 'Menu'} <span aria-hidden="true">{menuOpen ? '×' : '☰'}</span></button>
        <nav id="main-nav" className={menuOpen ? 'nav-links open' : 'nav-links'} aria-label="Main navigation" onKeyDown={(e) => { if (e.key === 'Escape') { setMenuOpen(false); document.querySelector('.menu-toggle')?.focus() } }}>
          {nav.map(([id, label]) => <a key={id} href={'#' + id} onClick={() => setMenuOpen(false)}>{label}</a>)}
          <a className="nav-cta" href={cv || github} target="_blank" rel="noopener noreferrer" onClick={() => setMenuOpen(false)}>{cv ? 'Résumé' : 'GitHub'} ↗</a>
        </nav>
      </div>
    </header>
    <main id="main-content">
      <section id="dashboard" className="hero signal-hero">
        <div className="hero-stage">
          <SignatureScene />
          <div className="shell hero-composition">
            <div className="hero-topline"><span>INDEPENDENT DEVELOPER</span><span>PORTFOLIO / {new Date().getFullYear()}</span></div>
            <div className="hero-copy">
              <p className="eyebrow hero-kicker"><span className="tiny-dot" /> {hero.subheading || "I'm " + name} / {title}</p>
              <h1 className="manifesto"><span className="line-mask"><span>Beyond</span></span><span className="line-mask"><span>the <em>screen.</em></span></span></h1>
              <p className="hero-description">{hero.description || hero.headline || 'Building digital experiences where thoughtful design meets precise engineering.'}</p>
              <div className="actions"><a className="button primary" href="#projects">Enter the work <span aria-hidden="true">↘</span></a><a className="button secondary" href="#contact">Get in touch <span aria-hidden="true">↗</span></a></div>
              {hero.ctaText && safeLink(hero.ctaLink) && !['#projects','#contact'].includes(hero.ctaLink) && <a className="text-link" href={safeLink(hero.ctaLink)}>{hero.ctaText} ↗</a>}
            </div>
            <div className="hero-bottomline"><a href="#projects" className="scroll-cue"><span aria-hidden="true">↓</span> SCROLL TO DISCOVER</a>{cv ? <a href={cv} target="_blank" rel="noopener noreferrer">RÉSUMÉ ↗</a> : <a href={github} target="_blank" rel="noopener noreferrer">GITHUB ↗</a>}</div>
          </div>
        </div>
      </section>
      <section className="shell interlude" aria-label="Introduction">
        <p className="eyebrow"><span>00</span> / THE INTENT</p>
        <div className="interlude-copy"><h2>Not just how it looks.<br/><em>How it lives.</em></h2><div><p>{hero.headline || 'The web is a living medium. I approach every project as a chance to make the interface more intuitive, expressive and human.'}</p><div className="hero-profile">{heroContacts.map((item, i) => <span key={item._key || i}>{safeLink(item.href) ? <a href={safeLink(item.href)}>{item.title} ↗</a> : item.title}</span>)}</div></div></div>
        {stats.length > 0 && <div className="stats">{stats.map((stat, i) => <div key={stat._key || i}><strong>{stat.value}<small> {stat.unit}</small></strong><span>{stat.title}</span></div>)}</div>}
      </section>
      {loadState === 'error' && <div className="shell"><p className="notice" role="status">Some portfolio content is temporarily unavailable. <button className="text-link" onClick={() => { setLoadState('loading'); setAttempt((n) => n + 1) }}>Retry loading</button></p></div>}
      <section id="projects" className="section shell exhibition">
        <SectionHeading index="01" label="Selected work" title="The work." description={work.description || 'A selection of projects, experiments and digital experiences.'} />
        {tags.length > 0 && <div className="filters" aria-label="Filter projects">{['', ...tags].map((tag) => <button type="button" key={tag} aria-pressed={filter === tag} className={filter === tag ? 'active' : ''} onClick={() => setFilter(tag)}>{tag || 'All projects'}</button>)}</div>}
        <div className="exhibit-list">{shown.map((project, i) => {
          const src = imageSource(project.image, 1440, 900)
          const href = safeLink(project.link)
          return <article className="exhibit" key={project._key || project.title || i}>
            <div className="exhibit-copy">
              <div className="exhibit-number"><span>NO.</span>{String(i + 1).padStart(2, '0')}<span> / {String(shown.length).padStart(2, '0')}</span></div>
              <h3>{project.title}</h3>
              <p>{project.description}</p>
              <div className="tags">{list(project.tags).map((tag, n) => <span key={n}>{tag}</span>)}</div>
              {href && <a className="button secondary exhibit-link" href={href} target="_blank" rel="noopener noreferrer">View project <span aria-hidden="true">↗</span></a>}
            </div>
            <div className="exhibit-visual">
              <div className="exhibit-frame"><div className="frame-bar"><span><i/><i/><i/></span><span>SELECTED WORK / {String(i+1).padStart(2,'0')}</span><span>↗</span></div>
                {src ? <img src={src} alt={project.title ? project.title + ' project preview' : 'Project preview'} width="1440" height="900" loading="lazy" decoding="async" /> : <div className="exhibit-placeholder" aria-hidden="true">D<span>/</span></div>}
              </div>
              <div className="exhibit-caption"><span>{project.title}</span><span>PROJECT ARCHIVE — {String(i+1).padStart(2,'0')}</span></div>
            </div>
          </article>
        })}</div>
        {!shown.length && <div className="empty-state"><p>{loadState === 'loading' ? 'Loading selected work…' : 'Explore my repositories for more of my work.'}</p><a className="text-link" href={github}>View GitHub ↗</a></div>}
      </section>
      <section id="about" className="section shell">
        <SectionHeading index="02" label="About me" title="Behind the interface." />
        <div className="about-grid"><div className="portrait">{portrait ? <img src={portrait} alt={name + ', ' + title} width="720" height="820" loading="lazy" decoding="async" /> : <span aria-hidden="true">D.</span>}<div className="portrait-label">{name} <span>{title}</span></div></div>
          <div className="about-copy"><h3>{about.subtitle || 'Design-minded. Detail-oriented.'}</h3>{aboutParagraphs.length ? aboutParagraphs.map((p, i) => <p key={i}>{p}</p>) : <p>I enjoy creating clean, functional interfaces and turning ideas into engaging experiences on the web.</p>}
          {safeLink(about.ctaLink) && about.cta ? <a className="button secondary" href={safeLink(about.ctaLink)}>{about.cta} ↗</a> : <a className="button secondary" href="#contact">Let's connect ↗</a>}</div></div>
      </section>
      <section id="skills" className="section shell">
        <SectionHeading index="03" label="Toolkit" title={skills.title || 'Tools of the trade.'} description={skills.description} />
        {skillItems.length ? <div className="skills-grid">{skillItems.map((skill, i) => <div className="skill-card" key={skill._key || i}><span className="skill-index">{String(i + 1).padStart(2, '0')}</span><h3>{skill.title}</h3>{Number.isFinite(skill.level) && <><div className="skill-meter" aria-hidden="true"><span style={{ width: Math.max(0, Math.min(100, skill.level)) + '%' }} /></div><p>{Math.max(0, Math.min(100, skill.level))}% self-rated proficiency</p></>}</div>)}</div> : <p className="empty-state">{loadState === 'loading' ? 'Loading toolkit…' : 'See my projects on GitHub for technologies in use.'}</p>}
      </section>
      {list(testimonials.testimonialsList).length > 0 && <section id="testimonials" className="section shell">
        <SectionHeading index="04" label="Kind words" title={testimonials.title || 'What people say.'} description={testimonials.description} />
        <div className="testimonial-grid">{list(testimonials.testimonialsList).map((item, i) => <figure className="quote-card" key={item._key || i}><span className="quote-mark" aria-hidden="true">“</span><blockquote>{item.quote}</blockquote><figcaption><strong>{item.author}</strong><span>{[item.role, item.company].filter(Boolean).join(' · ')}</span></figcaption></figure>)}</div>
      </section>}
      <section id="contact" className="section shell contact-section">
        <SectionHeading index={list(testimonials.testimonialsList).length ? '05' : '04'} label="Get in touch" title="Let’s make it matter." description={contact.description || 'Have a project in mind? I would love to hear about it.'} />
        <div className="contact-grid"><div className="contact-info"><h3>Start a conversation.</h3><p>Connect with me online or send a message.</p><Links items={contactLinks.length ? contactLinks : [{ name: 'GitHub', link: github }]} /></div><ContactForm endpoint={contact.formspreeEndpoint} /></div>
      </section>
    </main>
    <footer className="site-footer"><div className="shell footer-display" aria-hidden="true">DAVE<span>.CODES</span></div><div className="shell footer-inner"><div><a className="wordmark" href="#dashboard"><span className="logo-mark">D.</span> dave<span className="accent">.codes</span></a><p>© {new Date().getFullYear()} {name}. All rights reserved.</p></div><Links items={footer.socialLinks} /><Links items={footer.legalLinks} /><a className="text-link" href="#dashboard">Back to top ↑</a></div></footer>
  </div>
}
