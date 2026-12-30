import Link from "next/link";
import { content, LANGS, LINKS, type Lang } from "@/lib/content";
import { Figure } from "./Figure";
import { Game } from "./Game";
import { Measure } from "./Measure";

export function Portfolio({ lang }: { lang: Lang }) {
  const t = content[lang];

  return (
    <main>
      <header className="hero" data-part="portada">
        <nav className="languages" aria-label={t.language}>
          {LANGS.map(({ code, name, href }) =>
            code === lang
              ? <span key={code} aria-current="true">{name}</span>
              : <Link key={code} href={href} lang={code} hrefLang={code}>{name}</Link>,
          )}
        </nav>
        <div className="text" data-text>
          <h1>Francisco Diaz Malbran</h1>
          <p>{t.claim}</p>
          <p className="actions">
            <a className="button" href={LINKS.linkedin}>LinkedIn</a>
            <a className="button plain" href={LINKS.github}>GitHub</a>
          </p>
        </div>
        <Game t={t.game} />
      </header>

      {t.steps.map((step) => (
        <section className="step" key={step.figure} data-part={step.figure}>
          <Figure name={step.figure} />
          <div className="text" data-text>
            <h2>{step.title}</h2>
            <p>{step.text}</p>
          </div>
        </section>
      ))}

      <section className="projects" data-part="proyectos">
        <div className="text">
          <h2 data-text>{t.projects.title}</h2>
          <ul data-ring>
            {t.projects.list.map(({ name, url, text, proof, stack }) => (
              <li key={name}>
                <h3 data-text><a href={url}>{name}</a></h3>
                <p data-text>{text}</p>
                <p data-text className="proof">{proof}</p>
                <p data-text className="stack">{stack}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="step" data-part="contacto">
        <Figure name="telefono" />
        <div className="text" data-text>
          <h2>{t.contact.title}</h2>
          <p>{t.contact.text}</p>
          <p className="actions">
            <a className="button" href={`mailto:${LINKS.email}`}>{t.contact.mail}</a>
            <a className="button plain" href={LINKS.linkedin}>LinkedIn</a>
          </p>
        </div>
      </section>

      <footer>{t.visits}</footer>
      <Measure lang={lang} />
    </main>
  );
}
