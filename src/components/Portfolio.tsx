import Link from "next/link";
import { content, LINKS, REPOS, type Lang } from "@/lib/content";
import { AgentTrace } from "./AgentTrace";
import { PipeSizer } from "./PipeSizer";
import { LineMap, type Station } from "./LineMap";
import { Road } from "./Road";

export function Portfolio({ lang }: { lang: Lang }) {
  const t = content[lang];
  const other: Lang = lang === "es" ? "en" : "es";
  const slug = (name: string) => name.toLowerCase().replace(/\s+/g, "-");
  const stations: Station[] = [
    { id: "inicio", name: t.line.start },
    { id: "agente", name: "IA-seguros" },
    { id: "racional", name: "Racional API" },
    ...t.more.items.map((p) => ({ id: slug(p.name), name: p.name })),
    { id: "recorrido", name: t.nav.path },
    { id: "contacto", name: t.nav.contact },
  ];

  return (
    <>
      <Road notCovered={t.hero.notCovered} />
      <a className="skip" href="#agente">{t.skip}</a>
      <Link className="language" href={other === "en" ? "/en/" : "/"} lang={other} hrefLang={other}>{t.switchTo}</Link>

      <header className="stop hero" id="inicio" data-station={t.line.start}>
        <div className="sign">
          <h1><span>Francisco</span> <span>Diaz Malbran</span></h1>
          <p className="claim">{t.hero.claim}</p>
          <p>{t.hero.detail}</p>
          <nav>
            <a href="#agente">{t.nav.work}</a>
            <a href="#recorrido">{t.nav.path}</a>
            <a href="#contacto">{t.nav.contact}</a>
          </nav>
        </div>
      </header>

      <main>
        <section className="stop right" id="agente" data-station="IA-seguros">
          <div className="sign">
            <h2>{t.agent.title}</h2>
            <p>{t.agent.text}</p>
            <p>{t.agent.why}</p>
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
            <p className="fine">{t.agent.stack}</p>
            <a className="button" href={REPOS.agent}>{t.agent.code}</a>
          </div>
        </section>

        <section className="stop" id="racional" data-station="Racional API">
          <div className="sign">
            <h2>{t.pipe.title}</h2>
            <p>{t.pipe.text}</p>
            <PipeSizer t={t.pipe} lang={lang} />
            <p className="fine">{t.pipe.stack}</p>
            <a className="button" href={REPOS.pipe}>{t.pipe.code}</a>
          </div>
        </section>

        <section className="more">
          {t.more.items.map((p, i) => (
            <div key={p.name} id={slug(p.name)} data-station={p.name} className={`stop minor ${i % 2 ? "" : "right"}`}>
              {i === 0 && <h2 className="sign plate">{t.more.title}</h2>}
              <article className="sign">
                <h3>{p.name}</h3>
                <p>{p.text}</p>
                <p className="fine">{p.stack}</p>
                <a className="button" href={p.url} aria-label={`${t.more.code}: ${p.name}`}>{t.more.code}</a>
              </article>
            </div>
          ))}
        </section>

        <section className="stop" id="recorrido" data-station={t.nav.path}>
          <div className="sign">
            <h2>{t.path.title}</h2>
            <ol className="path">
              {t.path.items.map((i) => (
                <li key={i.what}>
                  <span className="when">{i.when}</span>
                  <h3>{i.what}</h3>
                  <p className="where">{i.where}</p>
                  <p>{i.text}</p>
                </li>
              ))}
            </ol>
            <h3>{t.path.stackTitle}</h3>
            <dl className="stack">
              {t.path.stack.map(([k, v]) => (
                <div key={k}><dt>{k}</dt><dd>{v}</dd></div>
              ))}
            </dl>
          </div>
        </section>
      </main>

      <footer className="stop right" id="contacto" data-station={t.nav.contact}>
        <div className="sign">
          <h2>{t.contact.title}</h2>
          <p>{t.contact.text}</p>
          <a className="mail" href={`mailto:${LINKS.email}`}>{LINKS.email}</a>
          <p className="actions">
            <a className="button" href={LINKS.linkedin}>LinkedIn</a>
            <a className="button" href={LINKS.github}>GitHub</a>
          </p>
        </div>
      </footer>
      <LineMap label={t.line.label} stations={stations} />
    </>
  );
}
