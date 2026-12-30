import type { FigureName } from "./figures";

export type Lang = "es" | "en";

export const LINKS = {
  github: "https://github.com/frandiaz99",
  linkedin: "https://www.linkedin.com/in/francisco-diaz-malbran",
  email: "fdmalbran@gmail.com",
};

export const REPOS = {
  seguros: "https://github.com/frandiaz99/IA-seguros",
  racional: "https://github.com/frandiaz99/vialidad_grafo",
};

type Step = { figure: FigureName; title: string; text: string };

const es = {
  title: "Francisco Diaz Malbran, AI Engineer y desarrollador full stack",
  description:
    "Construyo agentes con LLM, sistemas RAG y APIs en Python, y compruebo que funcionen con evaluaciones y tests. La Plata, Argentina.",
  switchTo: "English",
  claim: "Construyo agentes de IA y mido si funcionan.",
  cv: { label: "Ver CV", url: "/my-portafolio/francisco-diaz-malbran-cv-es.pdf" },
  game: {
    locale: "es-AR",
    help: "Desarme, un juego de bloques. Flechas a los costados para mover, arriba para girar y abajo para bajar.",
    bot: "Juega un bot",
    you: "Jugás vos",
    score: "Puntos",
    record: "Tu récord",
    left: "Mover a la izquierda",
    turn: "Girar",
    right: "Mover a la derecha",
    play: "Jugar",
    finish: "Terminar",
    result: "Hiciste {n} puntos",
    newRecord: "Es tu mejor partida.",
    again: "Jugar",
    close: "Cerrar",
    ranking: "Ranking",
    seeRanking: "Ver el ranking",
    place: "Puesto {n}",
    initials: "Tus tres iniciales, para el ranking",
    save: "Guardar",
    sending: "Guardando",
    loading: "Cargando…",
    empty: "Todavía no jugó nadie. Estrenalo.",
    offline: "El ranking no responde.",
    problems: {
      blocked: "Elegí otras iniciales.",
      busy: "Hay muchos envíos ahora. Probá en un minuto.",
      failed: "No se pudo guardar. Probá de nuevo.",
    },
  },
  steps: [
    {
      figure: "paraguas",
      title: "Arranqué en los seguros.",
      text: "Fui asesor durante tres años, antes de dedicarme al software.",
    },
    {
      figure: "catedral",
      title: "Estudié Sistemas en La Plata.",
      text: "Terminé la cursada en la UNLP. En la tesis mido cuánta energía consume un clúster con 8 placas NVIDIA A100.",
    },
    {
      figure: "notebook",
      title: "Hoy desarrollo full stack.",
      text: "Desde abril de 2026, en el Ministerio de Economía de la Provincia de Buenos Aires. React, C# y MySQL.",
    },
    {
      figure: "robot",
      title: "Y armo agentes de IA.",
      text: "En Python, con LangGraph y RAG. Los pruebo con evaluaciones y tests.",
    },
  ] as Step[],
  projects: {
    title: "Dos proyectos",
    list: [
      { name: "IA-seguros", url: REPOS.seguros, text: "Responde si tu seguro te cubre y cita la cláusula." },
      { name: "Racional API", url: REPOS.racional, text: "Calcula desagües pluviales. Antes era un programa en Fortran." },
    ],
  },
  contact: {
    title: "¿Hablamos?",
    text: "Busco sumarme a un equipo que construya productos con IA. Escribime y coordinamos una charla.",
    mail: "Mail",
  },
};

export type Content = typeof es;

const en: Content = {
  title: "Francisco Diaz Malbran, AI engineer and full stack developer",
  description:
    "I build LLM agents, RAG systems and APIs in Python, and check that they work with evals and tests. La Plata, Argentina.",
  switchTo: "Español",
  claim: "I build AI agents and measure whether they work.",
  cv: { label: "Résumé", url: "/my-portafolio/francisco-diaz-malbran-cv-en.pdf" },
  game: {
    locale: "en-US",
    help: "Desarme, a block game. Side arrows to move, up to turn and down to drop.",
    bot: "A bot is playing",
    you: "You’re playing",
    score: "Score",
    record: "Your best",
    left: "Move left",
    turn: "Turn",
    right: "Move right",
    play: "Play",
    finish: "Finish",
    result: "You scored {n}",
    newRecord: "That’s your best game.",
    again: "Play",
    close: "Close",
    ranking: "Ranking",
    seeRanking: "See the ranking",
    place: "You’re number {n}",
    initials: "Your three initials, for the ranking",
    save: "Save",
    sending: "Saving",
    loading: "Loading…",
    empty: "Nobody has played yet. Be the first.",
    offline: "The ranking isn’t responding.",
    problems: {
      blocked: "Pick other initials.",
      busy: "Too many scores right now. Try again in a minute.",
      failed: "Your score wasn’t saved. Try again.",
    },
  },
  steps: [
    {
      figure: "paraguas",
      title: "I started in insurance.",
      text: "I spent three years as an advisor before moving into software.",
    },
    {
      figure: "catedral",
      title: "I studied Information Systems in La Plata.",
      text: "I finished my coursework at UNLP, in Argentina. My thesis measures how much energy a cluster with 8 NVIDIA A100 GPUs uses.",
    },
    {
      figure: "notebook",
      title: "Now I’m a full stack developer.",
      text: "Since April 2026, at the Ministry of Economy of the Province of Buenos Aires. React, C# and MySQL.",
    },
    {
      figure: "robot",
      title: "And I build AI agents.",
      text: "In Python, with LangGraph and RAG. I check them with evals and tests.",
    },
  ],
  projects: {
    title: "Two projects",
    list: [
      { name: "IA-seguros", url: REPOS.seguros, text: "Tells you if your car insurance covers you, and cites the clause." },
      { name: "Racional API", url: REPOS.racional, text: "Sizes storm drains. It used to be a Fortran program." },
    ],
  },
  contact: {
    title: "Let’s talk",
    text: "I’m looking to join a team that builds AI products. Write to me and we’ll set up a call.",
    mail: "Email",
  },
};

export const content: Record<Lang, Content> = { es, en };
