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
- `src/lib/world.ts`: la escena 3D (Three.js). La vía y las estaciones se ubican según la posición de los carteles (`.stop`) en la página, y el tren para en cada una.
- `src/lib/train.ts`: el tren, modelado en código. `src/lib/car.ts` es el auto del paso a nivel.
- `models/`: casas, edificios y vehículos de [Kenney](https://kenney.nl) (CC0). Para sumar o cambiar modelos, poné el `.glb` en su carpeta y corré `npm run models`, que los junta en `src/lib/city.bin`.
- `src/components/`: los carteles, el mapa de la línea, la consulta de IA-seguros y el calculador.

Cada push a `main` publica el sitio con GitHub Actions.
