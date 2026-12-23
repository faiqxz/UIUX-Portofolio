import React, { useEffect, useRef, useState } from "react";
import GlyphArt, { GlyphPhoto, laurel, letter } from "./ascii/GlyphArt.tsx";
import Cursor from "./components/Cursor.tsx";
import Gate, { gateWillPlay } from "./components/Gate.tsx";
import ProjectViewer from "./components/ProjectViewer.tsx";
import WorkGrid, { Colonnade } from "./components/Work.tsx";
import { useRoute, type PanelId } from "./route.ts";
import { startSmoothScroll } from "./smoothScroll.ts";
import { AWARDS, CREDENTIALS, EXPERIENCE, LINKS, ORGANIZATIONS, PROJECTS, PUBLICATIONS, SKILLS, STATUES } from "./content.ts";

/*
  The whole site is one screen: six panels set like the metopes of a Doric frieze. Opening a panel lets
  it grow in place while the others fold into strips you can still click. All text is always in the
  page, so search engines and visitors without JavaScript get it as a plain, stacked document
  (see "The frieze" in index.css).
*/

/** Text that arrives word by word when its panel opens. `*word*` gets an underline drawn beneath it. */
function Words({ text, className = "" }: { text: string; className?: string }) {
  return (
    <p className={`words ${className}`}>
      {text.split(" ").map((w, i) => {
        const mark = w.startsWith("*");
        return (
          <React.Fragment key={i}>
            <span className={mark ? "word word--mark" : "word"} style={{ "--i": i } as React.CSSProperties}>
              {w.replaceAll("*", "")}
            </span>{" "}
          </React.Fragment>
        );
      })}
    </p>
  );
}

function Out({ href, children, className = "link" }: { href: string; children: React.ReactNode; className?: string }) {
  const external = !href.startsWith("mailto:");
  return (
    <a href={href} className={className} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
      {children}
    </a>
  );
}

interface PanelProps {
  id: PanelId;
  letter: string;
  title: React.ReactNode;
  name: string;
  tile: React.ReactNode;
  children: React.ReactNode;
  heading?: "h1" | "h2";
}

export default function App() {
  const { route, open, close, step } = useRoute();
  const [gate, setGate] = useState(gateWillPlay);
  const [ready, setReady] = useState(() => !gateWillPlay());
  const [letters, setLetters] = useState(0);
  const [job, setJob] = useState(0);
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const last = useRef<PanelId | null>(null);
  const root = useRef<HTMLElement>(null);

  const current = route.panel;

  // Keyboard focus follows the panel: into it when it opens, back to its tile when it closes.
  const mounted = useRef(false);
  useEffect(() => {
    const el = (id: PanelId, sel: string) => root.current?.querySelector<HTMLElement>(`[data-panel="${id}"] ${sel}`);
    if (mounted.current) {
      if (current) el(current, ".panel__title")?.focus({ preventScroll: true });
      else if (last.current) el(last.current, ".panel__hit")?.focus({ preventScroll: true });
    }
    mounted.current = true;
    last.current = current;
  }, [current]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && current && !route.project && !gate) close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  useEffect(startSmoothScroll, []);

  const connect = (e: React.FormEvent) => {
    e.preventDefault();
    const from = email.trim();
    if (!from) return;
    // Opens the visitor's mail app with a short note, so the request actually reaches Faiq.
    const body = `Hi Faiq,\n\nI'd like to talk about a project. You can reach me at ${from}.\n`;
    window.location.href = `mailto:${LINKS.email}?subject=${encodeURIComponent("Let's talk")}&body=${encodeURIComponent(body)}`;
    setSent(true);
  };

  const panel = ({ id, letter: ch, title, name, tile, children, heading: H = "h2" }: PanelProps) => {
    const isOpen = current === id;
    return (
      <section className={`panel panel--${id}`} data-panel={id} data-state={isOpen ? "open" : current ? "strip" : "home"}>
        <div className="panel__tile">{tile}</div>
        <header className="panel__head">
          <span className="panel__num" aria-hidden="true">
            {ch}
          </span>
          <H className="panel__title" tabIndex={-1}>
            {title}
          </H>
          <button type="button" className="panel__close" onClick={close} hidden={!isOpen}>
            Close
          </button>
        </header>
        <div className="panel__body" id={`${id}-body`} data-smooth>
          <div className="panel__inner">{children}</div>
        </div>
        {!isOpen && <button type="button" className="panel__hit" aria-expanded={false} aria-controls={`${id}-body`} aria-label={`Open ${name}`} data-cursor="Open" onClick={() => open(id)} />}
      </section>
    );
  };

  return (
    <>
      <main ref={root} className="frieze" data-open={current ?? undefined} data-ready={ready || undefined} inert={gate && !ready ? true : undefined}>
        {panel({
          id: "about",
          letter: "Α",
          name: "about Faiq",
          heading: "h1",
          title: (
            <>
              <span>Al Ikhsan</span> <span>Faiq</span>
            </>
          ),
          tile: (
            <>
              <p className="tile__lead">Design engineer for UI/UX, frontend and AI</p>
              <GlyphArt src={STATUES.athena} className="statue statue--athena" align={[1, 1]} play={ready} onCount={setLetters} />
              <p className="tile__note" aria-hidden="true">
                Athena, goddess of craft,
                <br />
                in {letters ? letters.toLocaleString("en-US") : "several thousand"} letters
              </p>
            </>
          ),
          children: (
            <div className="about">
              <Words className="statement" text="I design products that *last,* and I *build* them too." />
              <p className="prose rise">
                Hi, I'm Al Ikhsan Faiq, but call me Faiq. I specialize in human-centered UI/UX and AI-native design engineering: user research and prototypes in Figma, production frontends in React and
                TypeScript, and AI features built in from day one.
              </p>
              <div className="actions rise">
                <button type="button" className="btn btn--solid" onClick={() => open("work")}>
                  See my work
                </button>
                <Out href={LINKS.resume} className="btn">
                  Résumé
                </Out>
              </div>
              <div className="facts">
                <GlyphPhoto src={LINKS.portrait} alt="Portrait of Al Ikhsan Faiq" width={800} height={800} size={5} active={current === "about"} delay={1100} className="facts__photo" />
                <dl>
                  <div>
                    <dt>Based in</dt>
                    <dd>Palembang, South Sumatra, Indonesia</dd>
                  </div>
                  <div>
                    <dt>Studied</dt>
                    <dd>Information Systems at Universitas Sriwijaya, graduated Cum Laude in 3.5 years with a 3.96 GPA</dd>
                  </div>
                  <div>
                    <dt>Now</dt>
                    <dd>Frontend developer on the medical record system of RS UMMI</dd>
                  </div>
                </dl>
              </div>
            </div>
          )
        })}

        {panel({
          id: "work",
          letter: "Β",
          name: "selected work",
          title: "Selected work",
          tile: (
            <>
              <p className="tile__lead">{PROJECTS.length} products, from a national competition winner to a school's learning portal</p>
              <Colonnade playing={ready && current === null} />
            </>
          ),
          children: <WorkGrid onOpen={slug => open("work", slug)} />
        })}

        {panel({
          id: "skills",
          letter: "Γ",
          name: "what I do",
          title: "What I do",
          tile: (
            <>
              <ul className="tile__list">
                {SKILLS.map(s => (
                  <li key={s.title}>{s.title}</li>
                ))}
              </ul>
              <GlyphArt paint={letter("Γ")} size={8} className="numeral" play={ready} />
            </>
          ),
          children: (
            <>
              <Words className="statement statement--wide" text="From the first interview to the *shipped* interface, in one pair of hands." />
              <div className="columns">
                {SKILLS.map((s, i) => (
                  <div key={s.title} className="columns__col rise" style={{ "--i": i * 2 } as React.CSSProperties}>
                    <h3>{s.title}</h3>
                    <ul>
                      {s.skills.map(k => (
                        <li key={k}>{k}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </>
          )
        })}

        {panel({
          id: "experience",
          letter: "Δ",
          name: "experience",
          title: "Experience",
          tile: (
            <>
              <p className="tile__foot">
                Now at RS UMMI,
                <br />
                frontend developer
              </p>
              <GlyphArt paint={letter("Δ")} size={8} className="numeral" play={ready} />
            </>
          ),
          children: (
            <>
              <ol className="jobs">
                {EXPERIENCE.map((x, i) => {
                  const isOpen = job === i;
                  return (
                    <li key={x.role} className="rise" style={{ "--i": i } as React.CSSProperties} data-open={isOpen || undefined}>
                      <h3>
                        <button type="button" aria-expanded={isOpen} onClick={() => setJob(isOpen ? -1 : i)}>
                          <span className="jobs__role">{x.role}</span>
                          <span className="jobs__org">{x.company}</span>
                          <span className="jobs__when">{x.period.replace("-", "to")}</span>
                        </button>
                      </h3>
                      <div className="jobs__more">
                        <div>
                          <p className="prose">{x.description}</p>
                          <p className="jobs__result">{x.metrics}</p>
                          {x.link && (
                            <p>
                              <Out href={x.link}>{x.link.replace(/^https?:\/\/|\/$/g, "")}</Out>
                            </p>
                          )}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ol>
              <h3 className="subhead">On campus</h3>
              <div className="orgs">
                {ORGANIZATIONS.map(o => (
                  <article key={o.organization}>
                    <GlyphPhoto src={o.image} alt={`${o.organization} team`} width={16} height={10} active={current === "experience"} />
                    <h4>{o.organization}</h4>
                    <p className="orgs__role">
                      {o.role}, {o.period.replace("-", "to")}
                    </p>
                    <ul>
                      {o.bullets.map(b => (
                        <li key={b}>{b}</li>
                      ))}
                    </ul>
                  </article>
                ))}
              </div>
            </>
          )
        })}

        {panel({
          id: "recognition",
          letter: "Ε",
          name: "recognition",
          title: "Recognition",
          tile: (
            <>
              <p className="tile__foot">
                3rd place, national UI/UX,
                <br />
                SI FEST 2024
              </p>
              <GlyphArt paint={laurel} inks="bronze" size={7} className="laurel" align={[0.5, 0.5]} play={ready} />
            </>
          ),
          children: (
            <div className="honours">
              <section>
                <h3 className="subhead">Awards</h3>
                <ul className="rows">
                  {AWARDS.map((a, i) => (
                    <li key={a.title} className="rise" style={{ "--i": i } as React.CSSProperties}>
                      <strong>{a.title}</strong>
                      <span>{a.detail}</span>
                      <span>{a.year}</span>
                    </li>
                  ))}
                </ul>
              </section>
              <section>
                <h3 className="subhead">Publications</h3>
                <ul className="rows rows--long">
                  {PUBLICATIONS.map((p, i) => (
                    <li key={p.title} className="rise" style={{ "--i": i + 2 } as React.CSSProperties}>
                      <Out href={p.link} className="rows__link">
                        {p.title}
                      </Out>
                      <span>{p.journal}</span>
                      <span>{p.date}</span>
                    </li>
                  ))}
                </ul>
              </section>
              <section>
                <h3 className="subhead">Certificates</h3>
                <ul className="rows">
                  {CREDENTIALS.map((c, i) => (
                    <li key={c.title} className="rise" style={{ "--i": i + 4 } as React.CSSProperties}>
                      <strong>{c.title}</strong>
                      <span>{c.detail}</span>
                    </li>
                  ))}
                </ul>
              </section>
            </div>
          )
        })}

        {panel({
          id: "contact",
          letter: "Ζ",
          name: "contact",
          title: "Say hello",
          tile: (
            <>
              <p className="tile__lead">Available for hire</p>
              <GlyphArt src={STATUES.zeus} inks="light" gamma={1.1} black={0.04} white={0.95} size={6} className="statue statue--zeus" play={ready} />
            </>
          ),
          children: (
            <div className="contact">
              <div>
                <Words className="statement" text="Let's build something that *lasts.*" />
                <p className="prose rise">I'm open to full-time roles, freelance projects and collaborations in UI/UX, frontend and AI-powered products.</p>
                <form onSubmit={connect} className="connect rise">
                  <label htmlFor="connect-email">Leave your email and I'll get back to you</label>
                  <div>
                    <input id="connect-email" type="email" autoComplete="email" placeholder="you@company.com" value={email} onChange={e => setEmail(e.target.value)} required />
                    <button type="submit" className="btn btn--light">
                      Write to Faiq
                    </button>
                  </div>
                  <p aria-live="polite">{sent ? "Opening your mail app with a short note." : ""}</p>
                </form>
                <ul className="channels rise">
                  <li>
                    <Out href={LINKS.whatsapp}>WhatsApp</Out>
                  </li>
                  <li>
                    <Out href={`mailto:${LINKS.email}`}>{LINKS.email}</Out>
                  </li>
                  <li>
                    <Out href={LINKS.linkedin}>LinkedIn</Out>
                  </li>
                  <li>
                    <Out href={LINKS.github}>GitHub</Out>
                  </li>
                </ul>
                <p className="colophon">
                  © {new Date().getFullYear()} Al Ikhsan Faiq. Set in GFS Didot and Commissioner. The statues are drawn live from public-domain photographs on Wikimedia Commons: the Athena of Velletri (Marie-Lan
                  Nguyen), the Rondanini Medusa and the Zeus of Otricoli.
                </p>
              </div>
              {current === "contact" && <GlyphArt src={STATUES.zeus} inks="light" gamma={1.1} black={0.04} white={0.95} size={7} align={[1, 1]} className="contact__zeus" play={ready} />}
            </div>
          )
        })}
      </main>

      <ProjectViewer slug={route.project} onClose={close} onStep={step} />
      <Cursor />
      {gate && <Gate onReveal={() => setReady(true)} onDone={() => setGate(false)} />}
    </>
  );
}
