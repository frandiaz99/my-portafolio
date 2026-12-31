# Portafolio de Francisco Diaz Malbran

Sitio personal en español (`/`) e inglés (`/en/`): https://frandiaz99.github.io/my-portafolio/

Empieza con un juego de bloques con ranking. Al bajar, el tablero se desarma y los bloques arman una figura en cada parte del recorrido. Después vienen dos proyectos y el contacto.

Next.js con exportación estática, React, canvas 2D y CSS. El ranking usa Supabase.

```bash
npm install
npm run dev        # http://localhost:3000/my-portafolio/
npm run build      # genera out/
npm run typecheck
```

- `src/lib/content.ts`: todos los textos y links, en los dos idiomas.
- `public/og.png` y `public/og-en.png`: imagen que aparece al compartir el link. Tienen el nombre y la frase escritos: si cambian en `content.ts`, hay que rehacerlas.
- `src/lib/game.ts`: reglas del juego, sin dibujo. Hasta que alguien juega, el tablero espera con una pieza flotando.
- `src/lib/figures.ts`: figuras y colores. Cada figura es una grilla de letras de 13 columnas; para sumar una, agregala ahí y usala en un paso de `content.ts`.
- `src/lib/blocks.ts`: dibuja el tablero y los bloques que viajan de una figura a la otra según el scroll. Se ubican solos según dónde estén en la página las figuras (`data-figure`) y los textos (`data-text`), donde se aclaran para que se pueda leer. En una lista con `data-ring` (los proyectos) rodean cada elemento, dan una vuelta y siguen.
- `src/components/Progress.tsx`: barra fija abajo con un bloque por parte de la página, que se llena según el scroll. Los nombres están en `content.ts`.
- `src/lib/scores.ts`: récord de cada persona, en su navegador, y ranking de todos, de donde sale el récord que se ve al lado del juego. Cada navegador tiene un número al azar para no mezclar a quienes usan las mismas iniciales.
- `src/lib/visit.ts`: mide las visitas sin identificar a nadie: segundos con la página a la vista, hasta qué parte llegó (`data-part`), si jugó y el idioma. No cuenta en `localhost` ni en un navegador que haya entrado una vez con `?yo`.
- `src/lib/api.ts`: conexión con Supabase. La clave que está en el código es pública.
- `supabase/migrations/`: base del proyecto `portafolio` de Supabase. La página no toca las tablas: llama a `top_scores()`, `save_score()`, que valida el puntaje, bloquea palabras y acepta hasta 30 envíos por minuto, y `log_visit()`. Si la base no responde, el juego sigue con el récord local.
- Para ver las visitas, en el editor SQL de Supabase: `select * from app.visits_by_week;`
- `.github/workflows/ranking.yml`: consulta el ranking cada tres días para que Supabase no pause el proyecto.

Cada push a `main` publica el sitio con GitHub Actions.
