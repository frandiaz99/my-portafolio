# Portafolio de Francisco Diaz Malbran

Sitio personal en español (`/`) e inglés (`/en/`): https://frandiaz99.github.io/my-portafolio/

Next.js con exportación estática, React, Three.js y CSS. Sin backend.

```bash
npm install
npm run dev        # http://localhost:3000/my-portafolio/
npm run build      # genera out/
npm run typecheck
```

- `src/lib/content.ts`: todos los textos, proyectos y links, en los dos idiomas.
- `src/lib/manning.ts`: cálculo de caños, portado de [Racional API](https://github.com/frandiaz99/vialidad_grafo).
- `src/lib/world.ts`: la escena 3D (Three.js). La ruta se dibuja según la posición de los carteles (`.stop`) en la página.
- `src/lib/car.ts`: el auto, modelado en código.
- `models/`: casas, edificios y vehículos de [Kenney](https://kenney.nl) (CC0). Para sumar o cambiar modelos, poné el `.glb` en su carpeta y corré `npm run models`, que los junta en `src/lib/city.bin`.
- `src/components/`: los carteles, la consulta de IA-seguros y el calculador.

Cada push a `main` publica el sitio con GitHub Actions.
