import { useEffect, useRef } from "react";
import { usePrefersReducedMotion } from "../hooks/usePrefersReducedMotion";
import { DISCIPLINES, EXPERIENCE, PROFILE, PROJECTS, SERVICES, STATS, VENDOR_PROJECTS } from "./content";
import { initLandingMotion } from "./motion";
import "./landing.css";

const asset = (p: string) => `${import.meta.env.BASE_URL}${p}`;

function Roll({ children }: { children: string }) {
  return (
    <span className="ks-roll" data-text={children}>
      {children}
    </span>
  );
}

export function LandingPage() {
  const rootRef = useRef<HTMLDivElement>(null);
  const reduceMotion = usePrefersReducedMotion();

  useEffect(() => {
    document.documentElement.classList.add("is-landing");
    let cancelled = false;
    let dispose: (() => void) | undefined;
    // Wait for fonts so line-splitting measures correctly. Async also makes
    // StrictMode's mount → unmount → mount a no-op for the first pass.
    void document.fonts.ready.then(() => {
      if (cancelled || !rootRef.current) return;
      dispose = initLandingMotion(rootRef.current, reduceMotion);
    });
    return () => {
      cancelled = true;
      dispose?.();
      document.documentElement.classList.remove("is-landing");
    };
  }, [reduceMotion]);

  const giant = `${PROFILE.name.split(" ")[0]} ${PROFILE.name.split(" ")[1] ?? ""}`.trim();

  return (
    <div className="landing is-loading" ref={rootRef}>
      {/* Preloader */}
      <div className="ks-preloader" id="ks-preloader" aria-hidden="true">
        <div className="ks-preloader__words">
          <span>Data</span>
          <span>Models</span>
          <span>Interfaces</span>
          <span>{PROFILE.name}</span>
        </div>
        <div className="ks-preloader__count">
          <span id="ks-preloader-count">0</span>
          <sup>%</sup>
        </div>
        <div className="ks-preloader__bar">
          <i id="ks-preloader-bar" />
        </div>
      </div>

      {/* Cursor */}
      <div className="ks-cursor" id="ks-cursor" aria-hidden="true">
        <div className="ks-cursor__dot" />
        <div className="ks-cursor__ring">
          <span className="ks-cursor__label" id="ks-cursor-label">
            View
          </span>
        </div>
      </div>
      <div className="ks-grain" aria-hidden="true" />

      {/* Header */}
      <header className="ks-header">
        <a href="#" data-scroll="#ks-hero" className="ks-header__logo" id="ks-logo" aria-label={`${PROFILE.name} home`}>
          <Roll>{`${PROFILE.initials}©`}</Roll>
        </a>
        <div className="ks-header__meta">
          <span className="ks-status-dot" />
          <span>{PROFILE.status}</span>
        </div>
        <div className="ks-header__meta">
          <span>{PROFILE.location}</span>&nbsp;<span id="ks-clock">00:00:00</span>
        </div>
        <nav className="ks-header__nav" aria-label="Main">
          <a href="#" data-scroll="#ks-work" id="ks-nav-work" className="ks-roll-link"><Roll>Work</Roll></a>
          <a href="#" data-scroll="#ks-about" id="ks-nav-about" className="ks-roll-link"><Roll>About</Roll></a>
          <a href="#explore" id="ks-nav-explore" className="ks-roll-link"><Roll>3D</Roll></a>
          <a href="#" data-scroll="#ks-contact" id="ks-nav-contact" className="ks-roll-link"><Roll>Contact</Roll></a>
        </nav>
      </header>

      <main>
        {/* Hero */}
        <section className="ks-hero" id="ks-hero">
          <canvas className="ks-hero__gl" id="ks-hero-gl" />
          <div className="ks-hero__vignette" />
          <div className="ks-hero__content">
            <p className="ks-hero__eyebrow ks-mono" data-hero-fade>
              ( {PROFILE.name} — {PROFILE.role} · {PROFILE.location} )
            </p>
            <h1 className="ks-hero__title" id="ks-hero-title">
              <span className="line"><span className="line__inner">Turning data</span></span>
              <span className="line"><span className="line__inner">into <em>decisions</em></span></span>
              <span className="line"><span className="line__inner">that move<span className="ks-accent">.</span></span></span>
            </h1>
          </div>
          <div className="ks-hero__bottom">
            <p className="ks-hero__intro" data-hero-fade>{PROFILE.intro}</p>
            <div className="ks-hero__actions" data-hero-fade>
              <a href="#explore" className="ks-pill ks-magnetic" id="ks-enter-3d" data-strength="0.3">
                <span className="ks-magnetic__inner">Enter the constellation ↗</span>
              </a>
              <a href="#" data-scroll="#ks-about" className="ks-hero__scroll ks-magnetic" id="ks-hero-scroll">
                <span className="ks-hero__scroll-circle ks-magnetic__inner">
                  <svg viewBox="0 0 100 100" className="ks-hero__scroll-text" aria-hidden="true">
                    <defs>
                      <path id="ks-circle" d="M50,50 m-37,0 a37,37 0 1,1 74,0 a37,37 0 1,1 -74,0" />
                    </defs>
                    <text>
                      <textPath href="#ks-circle">SCROLL TO EXPLORE • SCROLL TO EXPLORE • </textPath>
                    </text>
                  </svg>
                  <span className="ks-hero__scroll-arrow">↓</span>
                </span>
              </a>
            </div>
          </div>
        </section>

        {/* Marquee */}
        <section className="ks-marquee" aria-label="Disciplines">
          <div className="ks-marquee__track" id="ks-marquee-track">
            <div className="ks-marquee__group">
              {DISCIPLINES.map((d, i) => (
                <span key={d} className="ks-marquee__item">
                  <span>{i % 2 ? <em>{d}</em> : d}</span>
                  <i>✦</i>
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* About */}
        <section className="ks-about" id="ks-about">
          <p className="ks-label ks-mono"><span>01</span> — About</p>
          <p className="ks-about__statement" id="ks-statement">{PROFILE.statement}</p>
          <div className="ks-stats">
            {STATS.map((s) => (
              <div className="ks-stat" key={s.label}>
                <span className="ks-stat__num" data-count={s.value}>{reduceMotion ? s.value : 0}</span>
                <span className="ks-stat__plus">{s.suffix}</span>
                <p className="ks-stat__label">{s.label}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Experience */}
        <section className="ks-exp-wrap" id="ks-experience">
          <p className="ks-label ks-mono"><span>02</span> — Experience</p>
          <h2 className="ks-h2 ks-split">Where I've <em>shipped</em></h2>
          <div className="ks-exp">
            <div className="ks-exp__line"><i /></div>
            {EXPERIENCE.map((x) => (
              <article className="ks-exp__item" key={x.role + x.period}>
                <span className="ks-exp__dot" />
                <p className="ks-mono ks-exp__period">{x.period}</p>
                <div>
                  <h3>{x.role}</h3>
                  <p className="ks-exp__org">{x.org}</p>
                  <ul>
                    {x.points.map((p) => <li key={p}>{p}</li>)}
                  </ul>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Work (horizontal) */}
        <section className="ks-work" id="ks-work">
          <div className="ks-work__pin">
            <div className="ks-work__head">
              <p className="ks-label ks-mono"><span>03</span> — Selected Work</p>
              <h2 className="ks-h2 ks-split">Recent <em>systems</em></h2>
              <div className="ks-work__progress"><i id="ks-work-progress" /></div>
            </div>
            <div className="ks-work__track" id="ks-work-track">
              {PROJECTS.map((p, i) => {
                const body = (
                  <>
                    <div className="ks-card__media">
                      <img src={asset(p.image)} alt={`${p.title} — ${p.blurb}`} loading="lazy" />
                    </div>
                    <div className="ks-card__info">
                      <span className="ks-mono">{String(i + 1).padStart(2, "0")}</span>
                      <h3>{p.title}</h3>
                      <p>{p.tags}</p>
                    </div>
                  </>
                );
                const isExternal = Boolean(p.href?.startsWith("http"));
                return p.href ? (
                  <a
                    className="ks-card"
                    key={p.id}
                    href={p.href}
                    target={isExternal ? "_blank" : undefined}
                    rel={isExternal ? "noreferrer" : undefined}
                    data-cursor={isExternal ? "Visit" : "Explore"}
                    id={`ks-card-${p.id}`}
                  >
                    {body}
                  </a>
                ) : (
                  <article className="ks-card" key={p.id} id={`ks-card-${p.id}`}>
                    {body}
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* Vendor Projects */}
        <section className="ks-vendor" id="ks-vendor">
          <div className="ks-vendor__head">
            <p className="ks-label ks-mono"><span>04</span> — Vendor Projects</p>
            <h2 className="ks-h2 ks-split">Client <em>deliveries</em></h2>
          </div>
          <div className="ks-vendor__grid">
            {VENDOR_PROJECTS.map((v, i) => (
              <a
                key={v.id}
                href={v.href}
                target="_blank"
                rel="noreferrer"
                className="ks-vendor__card"
                data-cursor="Visit"
                id={`ks-vendor-${v.id}`}
              >
                <div className="ks-vendor__preview">
                  <div className="ks-vendor__chrome" aria-hidden="true">
                    <span className="ks-vendor__dots"><i /><i /><i /></span>
                    <span className="ks-vendor__url ks-mono">{v.domain}</span>
                    <span className="ks-vendor__live ks-mono">Live ↗</span>
                  </div>
                  <div className="ks-vendor__thumb">
                    <img src={asset(v.image)} alt={`${v.name} website preview`} loading="lazy" />
                  </div>
                </div>
                <div className="ks-vendor__body">
                  <div className="ks-vendor__meta ks-mono">
                    <span>( {String(i + 1).padStart(2, "0")} )</span>
                    <span>{v.sector}</span>
                  </div>
                  <h3>{v.name}</h3>
                  <p>{v.summary}</p>
                  <ul className="ks-vendor__chips ks-mono">
                    {v.highlights.map((h) => <li key={h}>{h}</li>)}
                  </ul>
                  <span className="ks-vendor__cta ks-mono">
                    Visit {v.domain} <i>↗</i>
                  </span>
                </div>
              </a>
            ))}
          </div>
        </section>

        {/* Index */}
        <section className="ks-index" id="ks-index">
          <p className="ks-label ks-mono"><span>05</span> — Index</p>
          <ul className="ks-index__list" id="ks-index-list">
            {PROJECTS.map((p) => {
              const isExternal = Boolean(p.href?.startsWith("http"));
              const rowBody = (
                <>
                  <span className="ks-index__name">{p.title}</span>
                  <span className="ks-index__type">{p.blurb}</span>
                  <span className="ks-index__year ks-mono">{isExternal ? `${p.year} ↗` : p.year}</span>
                </>
              );
              return (
                <li key={p.id}>
                  {p.href ? (
                    <a
                      className="ks-index__row"
                      href={p.href}
                      target={isExternal ? "_blank" : undefined}
                      rel={isExternal ? "noreferrer" : undefined}
                      data-img={asset(p.image)}
                      id={`ks-row-${p.id}`}
                    >
                      {rowBody}
                    </a>
                  ) : (
                    <div className="ks-index__row" data-img={asset(p.image)} id={`ks-row-${p.id}`}>
                      {rowBody}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
          <div className="ks-reveal" id="ks-reveal" aria-hidden="true">
            <img id="ks-reveal-img" src={asset(PROJECTS[0].image)} alt="" />
          </div>
        </section>

        {/* Services */}
        <section className="ks-services" id="ks-services">
          <p className="ks-label ks-mono"><span>06</span> — Capabilities</p>
          <h2 className="ks-h2 ks-split">What I <em>build</em></h2>
          <div className="ks-services__grid">
            {SERVICES.map((s, i) => (
              <article className="ks-service" key={s.title}>
                <span className="ks-service__num ks-mono">( 0{i + 1} )</span>
                <h3>{s.title}</h3>
                <p>{s.body}</p>
                <ul className="ks-mono">
                  {s.chips.map((c) => <li key={c}>{c}</li>)}
                </ul>
              </article>
            ))}
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="ks-footer" id="ks-contact">
        <div className="ks-footer__top">
          <p className="ks-label ks-mono"><span>07</span> — Contact</p>
          <h2 className="ks-h2 ks-split">Have a messy dataset?<br /><em>Let's ship it.</em></h2>
          <a href={PROFILE.links.linkedin} target="_blank" rel="noreferrer" className="ks-footer__cta ks-magnetic" id="ks-footer-cta" data-strength="0.5">
            <span className="ks-footer__cta-fill" />
            <span className="ks-magnetic__inner">Let's talk</span>
          </a>
        </div>
        <div className="ks-footer__links">
          <a href={PROFILE.links.linkedin} target="_blank" rel="noreferrer" className="ks-roll-link ks-footer__big" id="ks-linkedin"><Roll>LinkedIn ↗</Roll></a>
          <div className="ks-footer__socials">
            <a href={PROFILE.links.github} target="_blank" rel="noreferrer" className="ks-roll-link" id="ks-github"><Roll>GitHub</Roll></a>
            <a href="#explore" className="ks-roll-link" id="ks-footer-3d"><Roll>3D Constellation</Roll></a>
            <a href="#gallery" className="ks-roll-link" id="ks-footer-gallery"><Roll>Print Gallery</Roll></a>
            <a href="#backtest" className="ks-roll-link" id="ks-footer-backtest"><Roll>Backtest</Roll></a>
          </div>
        </div>
        <div className="ks-footer__giant" id="ks-footer-giant" aria-hidden="true">
          {giant.split("").map((c, i) => (
            <span key={i} className={i > giant.indexOf(" ") ? "is-alt" : ""}>{c === " " ? "\u00a0" : c}</span>
          ))}
        </div>
        <div className="ks-footer__bottom ks-mono">
          <span>© {new Date().getFullYear()} {PROFILE.name}</span>
          <span>React · GSAP · Lenis · WebGL</span>
          <a href="#" data-scroll="#ks-hero" className="ks-roll-link" id="ks-back-top"><Roll>Back to top ↑</Roll></a>
        </div>
      </footer>
    </div>
  );
}
