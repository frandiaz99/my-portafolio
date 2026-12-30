import type { FigureName } from "./figures";

export type Lang = "es" | "en";

export const LINKS = {
  github: "https://github.com/frandiaz99",
  linkedin: "https://www.linkedin.com/in/francisco-diaz-malbran",
  email: "fdmalbran@gmail.com",
};

type Step = { figure: FigureName; title: string; text: string };

const es = {
  title: "Francisco Diaz Malbran, AI Engineer y desarrollador full stack",
  description:
    "Construyo agentes con LLM, sistemas RAG y APIs en Python, y compruebo que funcionen con evaluaciones y tests. La Plata, Argentina.",
  switchTo: "English",
  claim: "Construyo agentes de IA y mido si funcionan.",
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
    again: "Jugar otra vez",
    close: "Cerrar",
  },
  steps: [
    {
      figure: "paraguas",
      title: "Arranqué en los seguros.",
      text: "Fui asesor durante tres años, antes de dedicarme al software.",
    },
  ] as Step[],
};

export type Content = typeof es;

const en: Content = {
  title: "Francisco Diaz Malbran, AI engineer and full stack developer",
  description:
    "I build LLM agents, RAG systems and APIs in Python, and check that they work with evals and tests. La Plata, Argentina.",
  switchTo: "Español",
  claim: "I build AI agents and measure whether they work.",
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
    again: "Play again",
    close: "Close",
  },
  steps: [
    {
      figure: "paraguas",
      title: "I started in insurance.",
      text: "I spent three years as an advisor before moving into software.",
    },
  ],
};

export const content: Record<Lang, Content> = { es, en };
