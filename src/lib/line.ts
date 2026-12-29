/** Desde este ancho la vía corre al lado de los carteles; por debajo, pasa entre ellos. */
export const isWide = () => window.innerWidth >= 960;

/** Altura de la ventana, en px, donde se considera que se está "en" una parada. */
export const eyeLine = () => (isWide() ? window.innerHeight / 2 : Math.min(250, window.innerHeight / 2));
