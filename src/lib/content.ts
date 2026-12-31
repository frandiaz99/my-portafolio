import type { FigureName } from "./figures";

export type Lang = "es" | "en";

export const LANGS: { code: Lang; name: string; href: string }[] = [
  { code: "es", name: "Español", href: "/" },
  { code: "en", name: "English", href: "/en/" },
];

export const LINKS = {
  github: "https://github.com/frandiaz99",
  linkedin: "https://www.linkedin.com/in/francisco-diaz-malbran",
  email: "fdmalbran@gmail.com",
};

const REPOS = {
  seguros: "https://github.com/frandiaz99/IA-seguros",
  racional: "https://github.com/frandiaz99/vialidad_grafo",
};

type Step = { figure: FigureName; /** Nombre corto, para la barra de avance */ name: string; title: string; text: string };

const es = {
  title: "Francisco Diaz Malbran, AI Engineer y desarrollador full stack",
  description:
    "Construyo agentes con LLM, sistemas RAG y APIs en Python, y compruebo que funcionen con evaluaciones y tests. La Plata, Argentina.",
  language: "Idioma",
  progress: "Partes de la página",
  start: "Inicio",
  claim: "Construyo agentes de IA y mido si funcionan.",
  game: {
    locale: "es-AR",
    help: "Desarme, un juego de bloques. Flechas a los costados para mover, arriba para girar y abajo para bajar.",
    idle: "Te toca",
    how: "Se juega con las flechas",
    you: "Jugás vos",
    score: "Puntos",
    best: "Récord",
    record: "Tu récord",
    left: "Mover a la izquierda",
    turn: "Girar",
    right: "Mover a la derecha",
    drop: "Bajar hasta el fondo",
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
    player: "Ya jugó {n} persona.",
    players: "Ya jugaron {n} personas.",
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
      name: "Seguros",
      title: "Arranqué en los seguros.",
      text: "Fui asesor durante tres años, antes de dedicarme al software.",
    },
    {
      figure: "catedral",
      name: "Estudios",
      title: "Estudié Sistemas en La Plata.",
      text: "Terminé la cursada en la UNLP. En la tesis mido cuánta energía consume un clúster con 8 placas NVIDIA A100.",
    },
    {
      figure: "notebook",
      name: "Trabajo",
      title: "Hoy desarrollo full stack.",
      text: "Desde abril de 2026, en el Ministerio de Economía de la Provincia de Buenos Aires, con React y C#. Migramos la base de datos de MySQL a Oracle.",
    },
    {
      figure: "robot",
      name: "Agentes",
      title: "Y armo agentes de IA.",
      text: "En Python, con LangGraph y RAG. Los pruebo con evaluaciones y tests.",
    },
  ] as Step[],
  projects: {
    name: "Proyectos",
    title: "Dos proyectos",
    list: [
      {
        name: "IA-seguros",
        url: REPOS.seguros,
        text: "Le preguntás si tu seguro de auto te cubre algo, como el granizo, y te responde citando la cláusula.",
        proof: "Lo probé con 31 consultas: al principio respondía bien 22 y ahora, 28.",
        stack: "Hecho con Python, LangGraph y RAG",
      },
      {
        name: "Racional API",
        url: REPOS.racional,
        text: "Calcula de qué tamaño tienen que ser los caños para que la lluvia no inunde la calle.",
        proof: "Pasé a Python un programa de los años 80. En dos redes reales da lo mismo que el original.",
        stack: "Hecho con Python, FastAPI y Docker",
      },
    ],
  },
  contact: {
    name: "Contacto",
    title: "¿Hablamos?",
    text: "Busco sumarme a un equipo que construya productos con IA. Escribime y coordinamos una charla.",
    mail: "Mail",
  },
  visits: "Este sitio cuenta visitas anónimas: cuánto duran, hasta dónde llegan y si juegan.",
};

export type Content = typeof es;

const en: Content = {
  title: "Francisco Diaz Malbran, AI engineer and full stack developer",
  description:
    "I build LLM agents, RAG systems and APIs in Python, and check that they work with evals and tests. La Plata, Argentina.",
  language: "Language",
  progress: "Page sections",
  start: "Start",
  claim: "I build AI agents and measure whether they work.",
  game: {
    locale: "en-US",
    help: "Desarme, a block game. Side arrows to move, up to turn and down to drop.",
    idle: "Your turn",
    how: "Use the arrows to play",
    you: "You’re playing",
    score: "Score",
    best: "High score",
    record: "Your best",
    left: "Move left",
    turn: "Turn",
    right: "Move right",
    drop: "Drop to the bottom",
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
    player: "{n} person has played.",
    players: "{n} people have played.",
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
      name: "Insurance",
      title: "I started in insurance.",
      text: "I spent three years as an advisor before moving into software.",
    },
    {
      figure: "catedral",
      name: "Studies",
      title: "I studied Information Systems in La Plata.",
      text: "I finished my coursework at UNLP, in Argentina. My thesis measures how much energy a cluster with 8 NVIDIA A100 GPUs uses.",
    },
    {
      figure: "notebook",
      name: "Work",
      title: "Now I’m a full stack developer.",
      text: "Since April 2026, at the Ministry of Economy of the Province of Buenos Aires, with React and C#. We moved the database from MySQL to Oracle.",
    },
    {
      figure: "robot",
      name: "Agents",
      title: "And I build AI agents.",
      text: "In Python, with LangGraph and RAG. I check them with evals and tests.",
    },
  ],
  projects: {
    name: "Projects",
    title: "Two projects",
    list: [
      {
        name: "IA-seguros",
        url: REPOS.seguros,
        text: "Ask if your car insurance covers something, like hail, and it answers citing the clause.",
        proof: "I tested it with 31 questions: it used to get 22 right and now it gets 28.",
        stack: "Built with Python, LangGraph and RAG",
      },
      {
        name: "Racional API",
        url: REPOS.racional,
        text: "Works out how big the pipes need to be so rain doesn’t flood the street.",
        proof: "I rewrote a 1980s program in Python. On two real networks, it matches the original.",
        stack: "Built with Python, FastAPI and Docker",
      },
    ],
  },
  contact: {
    name: "Contact",
    title: "Let’s talk",
    text: "I’m looking to join a team that builds AI products. Write to me and we’ll set up a call.",
    mail: "Email",
  },
  visits: "This site counts anonymous visits: how long they last, how far they get and whether they play.",
};

export const content: Record<Lang, Content> = { es, en };
