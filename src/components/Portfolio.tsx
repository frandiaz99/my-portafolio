import Link from "next/link";
import { content, LINKS, type Lang } from "@/lib/content";
import { Figure } from "./Figure";
import { Game } from "./Game";

export function Portfolio({ lang }: { lang: Lang }) {
  const t = content[lang];
  const other: Lang = lang === "es" ? "en" : "es";

  return (
    <main>
      <header className="hero">
        <div className="text" data-text>
          <h1>Francisco Diaz Malbran</h1>
          <p>{t.claim}</p>
          <p className="actions">
            <a className="button" href={t.cv.url}>{t.cv.label}</a>
            <a className="button plain" href={LINKS.linkedin}>LinkedIn</a>
            <a className="button plain" href={LINKS.github}>GitHub</a>
            <Link className="language" href={other === "en" ? "/en/" : "/"} lang={other} hrefLang={other}>{t.switchTo}</Link>
          </p>
        </div>
        <Game t={t.game} />
      </header>

      {t.steps.map((step) => (
        <section className="step" key={step.figure}>
          <Figure name={step.figure} />
          <div className="text" data-text>
            <h2>{step.title}</h2>
            <p>{step.text}</p>
          </div>
        </section>
      ))}

      <section className="projects">
        <div className="text" data-text>
          <h2>{t.projects.title}</h2>
          <ul>
            {t.projects.list.map(({ name, url, text }) => (
              <li key={name}>
                <h3><a href={url}>{name}</a></h3>
                <p>{text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="step">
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
    </main>
  );
}
