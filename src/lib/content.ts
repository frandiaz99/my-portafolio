export type Lang = "es" | "en";

export const LINKS = {
  github: "https://github.com/frandiaz99",
  linkedin: "https://www.linkedin.com/in/francisco-diaz-malbran",
  email: "fdmalbran@gmail.com",
};

const repo = (name: string) => `${LINKS.github}/${name}`;

export type Step = { kind: "ask" | "call" | "result" | "answer"; who: string; text: string };
export type Project = {
  name: string;
  text: string;
  stack: string;
  url: string;
  sign: "camera" | "quote" | "pin";
};

const es = {
  title: "Francisco Diaz Malbran, AI Engineer y desarrollador full stack",
  description:
    "Construyo agentes con LLM, sistemas RAG y APIs en Python, y compruebo que funcionen con evaluaciones y tests. La Plata, Argentina.",
  skip: "Ir al contenido",
  nav: { work: "Proyectos", path: "Recorrido", contact: "Contacto" },
  switchTo: "English",
  hero: {
    claim: "Construyo agentes de IA y mido si funcionan.",
    detail:
      "AI Engineer junior y desarrollador full stack en La Plata, Argentina. Agentes con LLM, RAG y APIs en Python, con evaluaciones y tests.",
    cta: "Ver proyectos",
    email: "Escribirme",
    hail: "Sí, eso es granizo. Mi proyecto principal te dice si el seguro lo cubre.",
    pause: "Parar el granizo",
    play: "Que siga el granizo",
    notCovered: "Terceros completo: no me lo cubren.",
  },
  agent: {
    title: "¿Me cubren el granizo?",
    text: "IA-seguros es un agente que responde consultas sobre seguros de auto. Mira la póliza del cliente, busca solo en las cláusulas de su plan y cita cada una. Si hay que hacer una denuncia, la aprueba una persona.",
    why: "Fui asesor de seguros durante tres años. De ahí sale este proyecto.",
    code: "Ver el código de IA-seguros",
    stack: "Python, LangGraph, RAG, Chroma, Pydantic",
    replay: "Repetir la consulta",
    caption: "Ejecución real del 24/11/2026, abreviada. Póliza simulada.",
    totals: "2 herramientas, 3 llamadas al LLM, 6.325 tokens, USD 0,0029, 4,9 segundos",
    steps: [
      { kind: "ask", who: "Cliente", text: "Tengo la póliza 1002 y el granizo me abolló el techo, ¿me lo cubren?" },
      { kind: "call", who: "consultar_poliza", text: 'numero_poliza: "1002"' },
      { kind: "result", who: "Póliza", text: "Plan Terceros completo, vigente, sin cláusulas adicionales" },
      { kind: "call", who: "buscar_condiciones", text: '"granizo daño parcial"' },
      { kind: "result", who: "Cláusula CA-DA 6.1, p. 29", text: "Cobertura de granizo en daños parciales. No incluida en el plan." },
      {
        kind: "answer",
        who: "Agente",
        text: "Tu póliza está vigente, pero el plan Terceros Completo no incluye la cobertura por granizo [CA-DA 6.1]. Los daños en el techo no están cubiertos.",
      },
    ] as Step[],
    metrics: [
      { from: "0,71", to: "0,90", label: "de exactitud en 31 casos, evaluados con un LLM como juez" },
      { from: "3", to: "0", label: "respuestas que contradicen la póliza" },
      { from: "", to: "154", label: "tests que corren sin red" },
    ],
  },
  pipe: {
    title: "De Fortran para DOS a una API",
    text: "Racional API calcula redes de desagüe pluvial. Reescribí en Python un programa de los años 80 y da los mismos resultados que el original en dos redes reales, de 99 y 41 nodos.",
    code: "Ver el código de Racional API",
    stack: "Python, FastAPI, Pydantic, Docker, GitHub Actions",
    try: "Probá el cálculo: cambiá el caudal o la pendiente y el caño se redimensiona. De paso, desagotás la calle.",
    flow: "Caudal",
    slope: "Pendiente",
    diameter: "Diámetro comercial",
    speed: "Velocidad",
    depth: "Altura del agua",
    formula: "Fórmula de Manning con n = 0,013 y diámetros cada 10 cm.",
  },
  more: {
    title: "También hice",
    code: "Ver código",
    items: [
      {
        name: "ArreglaYa",
        text: "Le sacás una foto a lo que se rompió. Claude diagnostica qué pasa y qué tan urgente es, y te ordena los profesionales más convenientes de tu zona. Prototipo.",
        stack: "TypeScript, Claude API, Zod",
        url: repo("ArreglaYa"),
        sign: "camera",
      },
      {
        name: "Mis Presupuestos",
        text: "Clientes, presupuestos en PDF y pagos parciales para trabajadores independientes. Tiene un modo demo para probarlo sin crear una cuenta.",
        stack: "Next.js, Supabase, Vitest, Playwright",
        url: repo("mispresupuestos"),
        sign: "quote",
      },
      {
        name: "Plancito",
        text: "App Android para anotar con amigos los lugares a los que quieren ir. Los grupos se actualizan en vivo y, si nadie decide, elige uno al azar.",
        stack: "Kotlin, Jetpack Compose, Supabase",
        url: repo("leira-app"),
        sign: "pin",
      },
    ] as Project[],
  },
  path: {
    title: "Cómo llegué hasta acá",
    items: [
      {
        when: "Desde abril de 2026",
        what: "Desarrollador full stack",
        where: "Ministerio de Economía de la Provincia de Buenos Aires",
        text: "React, C# y MySQL.",
      },
      {
        when: "Tesis en curso",
        what: "Licenciatura en Sistemas",
        where: "Universidad Nacional de La Plata",
        text: "Cursada completa. La tesis mide el consumo de energía en un clúster de HPC con 8 NVIDIA A100, usando SLURM, RAPL y NVML.",
      },
      {
        when: "Antes del software",
        what: "Asesor de seguros",
        where: "Tres años",
        text: "La base de IA-seguros, mi proyecto principal.",
      },
    ],
    stackTitle: "Con qué trabajo",
    stack: [
      ["Lenguajes", "Python, TypeScript, SQL, C#"],
      ["IA", "LangGraph, Chroma, MCP, Claude Code"],
      ["Web y APIs", "FastAPI, React, Next.js"],
      ["Datos e infraestructura", "PostgreSQL, MySQL, Docker, GitHub Actions"],
    ],
  },
  contact: {
    title: "¿Hablamos?",
    text: "Busco sumarme a un equipo que construya productos con IA.",
  },
};

export type Content = typeof es;

const en: Content = {
  title: "Francisco Diaz Malbran, AI engineer and full stack developer",
  description:
    "I build LLM agents, RAG systems and APIs in Python, and check that they work with evals and tests. La Plata, Argentina.",
  skip: "Skip to content",
  nav: { work: "Projects", path: "Background", contact: "Contact" },
  switchTo: "Español",
  hero: {
    claim: "I build AI agents and measure whether they work.",
    detail:
      "Junior AI engineer and full stack developer in La Plata, Argentina. LLM agents, RAG and Python APIs, with evals and tests.",
    cta: "See projects",
    email: "Email me",
    hail: "Yes, that’s hail. My main project tells you if your insurance covers it.",
    pause: "Stop the hail",
    play: "Bring back the hail",
    notCovered: "Third-party plan: not covered.",
  },
  agent: {
    title: "Am I covered for hail?",
    text: "IA-seguros is an agent that answers car insurance questions. It looks up the customer’s policy, searches only the clauses in their plan and cites each one. If a claim needs filing, a person approves it.",
    why: "I was an insurance advisor for three years. That’s where this project comes from.",
    code: "See the IA-seguros code",
    stack: "Python, LangGraph, RAG, Chroma, Pydantic",
    replay: "Replay the question",
    caption: "Real run from Nov 24, 2026, shortened and translated. Simulated policy.",
    totals: "2 tools, 3 LLM calls, 6,325 tokens, USD 0.0029, 4.9 seconds",
    steps: [
      { kind: "ask", who: "Customer", text: "I have policy 1002 and hail dented my roof. Am I covered?" },
      { kind: "call", who: "consultar_poliza", text: 'numero_poliza: "1002"' },
      { kind: "result", who: "Policy", text: "Full third-party plan, active, no additional clauses" },
      { kind: "call", who: "buscar_condiciones", text: '"granizo daño parcial"' },
      { kind: "result", who: "Clause CA-DA 6.1, p. 29", text: "Hail coverage for partial damage. Not included in the plan." },
      {
        kind: "answer",
        who: "Agent",
        text: "Your policy is active, but the full third-party plan doesn’t include hail coverage [CA-DA 6.1]. The damage to the roof isn’t covered.",
      },
    ],
    metrics: [
      { from: "0.71", to: "0.90", label: "accuracy on 31 cases, graded by an LLM judge" },
      { from: "3", to: "0", label: "answers that contradict the policy" },
      { from: "", to: "154", label: "tests that run offline" },
    ],
  },
  pipe: {
    title: "From DOS Fortran to an API",
    text: "Racional API sizes storm drain networks. I rewrote a 1980s program in Python, and it matches the original’s results on two real networks of 99 and 41 nodes.",
    code: "See the Racional API code",
    stack: "Python, FastAPI, Pydantic, Docker, GitHub Actions",
    try: "Try the calculation: change the flow or the slope and the pipe resizes. You’ll drain the street too.",
    flow: "Flow",
    slope: "Slope",
    diameter: "Commercial diameter",
    speed: "Velocity",
    depth: "Water depth",
    formula: "Manning’s equation with n = 0.013 and diameters in 10 cm steps.",
  },
  more: {
    title: "I also made",
    code: "See code",
    items: [
      {
        name: "ArreglaYa",
        text: "Take a photo of something broken. Claude diagnoses what’s wrong and how urgent it is, then ranks the best-placed professionals near you. Prototype.",
        stack: "TypeScript, Claude API, Zod",
        url: repo("ArreglaYa"),
        sign: "camera",
      },
      {
        name: "Mis Presupuestos",
        text: "Clients, PDF quotes and partial payments for freelancers. It has a demo mode, so you can try it without an account.",
        stack: "Next.js, Supabase, Vitest, Playwright",
        url: repo("mispresupuestos"),
        sign: "quote",
      },
      {
        name: "Plancito",
        text: "Android app to list the places you want to visit with friends. Groups update live and, if nobody can decide, it picks one at random.",
        stack: "Kotlin, Jetpack Compose, Supabase",
        url: repo("leira-app"),
        sign: "pin",
      },
    ],
  },
  path: {
    title: "How I got here",
    items: [
      {
        when: "Since April 2026",
        what: "Full stack developer",
        where: "Ministry of Economy, Province of Buenos Aires",
        text: "React, C# and MySQL.",
      },
      {
        when: "Thesis in progress",
        what: "B.Sc. in Information Systems",
        where: "National University of La Plata",
        text: "Coursework completed. The thesis measures energy use on an HPC cluster with 8 NVIDIA A100s, using SLURM, RAPL and NVML.",
      },
      {
        when: "Before software",
        what: "Insurance advisor",
        where: "Three years",
        text: "The groundwork for IA-seguros, my main project.",
      },
    ],
    stackTitle: "What I work with",
    stack: [
      ["Languages", "Python, TypeScript, SQL, C#"],
      ["AI", "LangGraph, Chroma, MCP, Claude Code"],
      ["Web and APIs", "FastAPI, React, Next.js"],
      ["Data and infrastructure", "PostgreSQL, MySQL, Docker, GitHub Actions"],
    ],
  },
  contact: {
    title: "Let’s talk",
    text: "I’m looking to join a team building products with AI.",
  },
};

export const content: Record<Lang, Content> = { es, en };
export const REPOS = { agent: repo("IA-seguros"), pipe: repo("vialidad_grafo") };
