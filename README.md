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
- `src/lib/game.ts`: reglas del juego y bot, sin dibujo.
- `src/lib/figures.ts`: figuras y colores. Cada figura es una grilla de letras de 13 columnas; para sumar una, agregala ahí y usala en un paso de `content.ts`.
- `src/lib/blocks.ts`: dibuja el tablero y los bloques que viajan de una figura a la otra según el scroll. Se ubican solos según dónde estén en la página las figuras (`data-figure`) y los textos (`data-text`), donde se aclaran para que se pueda leer.
- `public/`: el CV en cada idioma. Son copias sin teléfono; si los cambiás, revisá que el número no vuelva a aparecer.
- `src/lib/scores.ts`: récord de cada persona, en su navegador, y ranking de todos.
- `supabase/migrations/`: base del ranking, en el proyecto `portafolio` de Supabase. La página no toca la tabla: llama a `top_scores()` y `save_score()`, que valida el puntaje, bloquea palabras y acepta hasta 30 envíos por minuto. La clave que está en el código es pública. Si la base no responde, el juego sigue con el récord local.
- `.github/workflows/ranking.yml`: consulta el ranking cada tres días para que Supabase no pause el proyecto.

Cada push a `main` publica el sitio con GitHub Actions.
