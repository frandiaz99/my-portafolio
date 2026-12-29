import Link from "next/link";
import { content, LINKS, REPOS, type Lang, type Project } from "@/lib/content";
import { AgentTrace } from "./AgentTrace";
import { HailName } from "./HailName";
import { PipeSizer } from "./PipeSizer";
import { RoadTrip } from "./RoadTrip";

const pictograms: Record<Project["sign"], React.ReactNode> = {
  camera: (
    <>
      <path d="M12 32h17l7-11h28l7 11h17v47H12Z" />
      <circle cx="50" cy="54" r="15" fill="var(--sign)" />
      <circle cx="50" cy="54" r="7" />
    </>
  ),
  quote: (
    <>
      <path d="M22 8h39l17 17v67H22Z" />
      <path d="M33 38h34M33 52h34M33 72h16" stroke="var(--sign)" strokeWidth="6" />
      <path d="M61 8v17h17" fill="none" stroke="var(--sign)" strokeWidth="4" />
    </>
  ),
  pin: (
    <>
      <path d="M50 94C31 66 20 53 20 37a30 30 0 0 1 60 0c0 16-11 29-30 57Z" />
      <circle cx="50" cy="37" r="12" fill="var(--sign)" />
    </>
  ),
};

export function Portfolio({ lang }: { lang: Lang }) {
  const t = content[lang];
  const other: Lang = lang === "es" ? "en" : "es";

  return (
    <>
      <a className="skip" href="#agente">{t.skip}</a>

      <header className="hero">
        <nav>
          <a href="#agente">{t.nav.work}</a>
          <a href="#recorrido">{t.nav.path}</a>
          <a href="#contacto">{t.nav.contact}</a>
          <Link href={other === "en" ? "/en/" : "/"} lang={other} hrefLang={other}>{t.switchTo}</Link>
        </nav>
        <HailName
          lines={["Francisco", "Diaz Malbran"]}
          note={t.hero.hail}
          pauseLabel={t.hero.pause}
          playLabel={t.hero.play}
          claim={t.hero.claim}
        >
          <div>
            <p>{t.hero.detail}</p>
            <p className="actions">
              <a className="button solid" href="#agente">{t.hero.cta}</a>
              <a className="button" href={`mailto:${LINKS.email}`}>{t.hero.email}</a>
            </p>
          </div>
        </HailName>
      </header>

      <main>
        <section className="agent" id="agente">
          <div className="copy">
            <h2>{t.agent.title}</h2>
            <p>{t.agent.text}</p>
            <p>{t.agent.why}</p>
            <p className="fine">{t.agent.stack}</p>
            <a className="button" href={REPOS.agent}>{t.agent.code}</a>
          </div>
          <AgentTrace steps={t.agent.steps} totals={t.agent.totals} caption={t.agent.caption} replay={t.agent.replay} />
          <ul className="metrics">
            {t.agent.metrics.map((m) => (
              <li key={m.label}>
                <strong>
                  {m.from && <><s>{m.from}</s> <span aria-hidden="true">→</span> </>}
                  {m.to}
                </strong>
                {m.label}
              </li>
            ))}
          </ul>
        </section>

        <section className="pipe" id="racional">
          <div className="copy">
            <h2>{t.pipe.title}</h2>
            <div>
              <p>{t.pipe.text}</p>
              <p className="fine">{t.pipe.stack}</p>
              <a className="button" href={REPOS.pipe}>{t.pipe.code}</a>
            </div>
          </div>
          <PipeSizer t={t.pipe} lang={lang} />
        </section>

        <section className="more">
          <h2>{t.more.title}</h2>
          <ul>
            {t.more.items.map((p) => (
              <li key={p.name} className={`sign ${p.sign}`}>
                <svg viewBox="0 0 100 100" fill="currentColor" aria-hidden="true">{pictograms[p.sign]}</svg>
                <h3>{p.name}</h3>
                <p>{p.text}</p>
                <p className="fine">{p.stack}</p>
                <a href={p.url} aria-label={`${t.more.code}: ${p.name}`}>{t.more.code}</a>
              </li>
            ))}
          </ul>
        </section>

        <section className="path" id="recorrido">
          <h2>{t.path.title}</h2>
          <ol>
            {t.path.items.map((i) => (
              <li key={i.what}>
                <span className="when">{i.when}</span>
                <div>
                  <h3>{i.what}</h3>
                  <p className="where">{i.where}</p>
                  <p>{i.text}</p>
                </div>
              </li>
            ))}
          </ol>
          <h3 className="stack-title">{t.path.stackTitle}</h3>
          <dl>
            {t.path.stack.map(([k, v]) => (
              <div key={k}><dt>{k}</dt><dd>{v}</dd></div>
            ))}
          </dl>
        </section>
      </main>

      <footer id="contacto">
        <h2>{t.contact.title}</h2>
        <p>{t.contact.text}</p>
        <a className="mail" href={`mailto:${LINKS.email}`}>{LINKS.email}</a>
        <p className="actions">
          <a className="button" href={LINKS.linkedin}>LinkedIn</a>
          <a className="button" href={LINKS.github}>GitHub</a>
        </p>
      </footer>

      <RoadTrip
        notCovered={t.hero.notCovered}
        signs={["IA-seguros", "Racional API", ...t.more.items.map((p) => p.name)]}
      />
    </>
  );
}
