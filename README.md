# Portafolio de Francisco Diaz Malbran

Sitio personal en español (`/`) e inglés (`/en/`): https://frandiaz99.github.io/my-portafolio/

Next.js con exportación estática, React y CSS. Sin backend.

```bash
npm install
npm run dev        # http://localhost:3000/my-portafolio/
npm run build      # genera out/
npm run typecheck
```

- `src/lib/content.ts`: todos los textos, proyectos y links, en los dos idiomas.
- `src/lib/manning.ts`: cálculo de caños, portado de [Racional API](https://github.com/frandiaz99/vialidad_grafo).
- `src/components/`: el granizo de la portada, la consulta de IA-seguros y el calculador.

Cada push a `main` publica el sitio con GitHub Actions.
