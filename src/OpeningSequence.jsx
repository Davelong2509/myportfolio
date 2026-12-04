export default function OpeningSequence({title,paused}) {
  return <section id="dashboard" className="identity-hero" data-hero-motion={paused?'off':'on'} aria-label="Introduction">
    <div className="shell identity-composition">
      <div className="identity-role"><span aria-hidden="true" className="identity-role-mark"/>{title || 'Frontend developer'}</div>
      <h1 className="identity-name"><span>dave<span className="identity-period">.</span>codes</span></h1>
      <div className="identity-rule" aria-hidden="true"/>
      <div className="identity-description">
        <p>I build websites and interactive digital experiences with care for design, motion and the details that make them work.</p>
        <a className="identity-work" href="#projects"><span>Explore my work</span><span className="identity-arrow" aria-hidden="true">↘</span></a>
      </div>
    </div>
  </section>
}
