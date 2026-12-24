/* =====================================================================
   ILUSTRACIONES
   Se dibujan por código con el mismo trazo de tinta de la mascota.

   DIBUJO.vortice({ tamano, untado, frutas, toppings, temporada })
       el vaso según lo que elige el cliente; va en un <svg viewBox="0 -52 400 692">
   DIBUJO.helado(temporada)
       solo el helado; va en un <svg viewBox="84 -48 232 268">
   DIBUJO.arbol()
       el pastel como árbol de Navidad; va en un <svg viewBox="0 80 420 540">
   ===================================================================== */

const DIBUJO = (() => {
  const TINTA = "#1b1718";
  const MASA = "#c67f3f", MASA_OSCURA = "#8f4f22", MASA_CLARA = "#eab26c";
  const KRAFT = "#d3a67e", KRAFT_OSCURO = "#b5865c";

  const UNTADOS = {
    lechera: ["#f4e2b8", "#fff6df"], mermelada: ["#b8203a", "#ea6577"], abuelita: ["#6d3422", "#a4614a"],
    nutella: ["#4f2a1c", "#8b563f"], pistache: ["#a3b23f", "#d3dc86"], lotus: ["#c5732f", "#eba768"],
  };
  const COLORES = ["#e23a3f", "#f7b32b", "#2f9bd0", "#4fae5d", "#ef6fa3", "#ffffff"];

  // Números siempre iguales, para que el dibujo no brinque al cambiar una opción
  const azarFijo = semilla => () => ((semilla = (semilla * 16807) % 2147483647) - 1) / 2147483646;
  const n = v => Math.round(v * 10) / 10;

  // Trazo grueso con contorno de tinta: así se ven los rollos y el helado
  const rollo = (d, ancho, color, borde = 9) =>
    `<path d="${d}" stroke="${TINTA}" stroke-width="${ancho + borde}"/><path d="${d}" stroke="${color}" stroke-width="${ancho}"/>`;

  // Arco del frente de una vuelta: de izquierda a derecha, colgando al centro
  const arco = (cx, cy, rx, cuelga, inclina, dy = 0, mete = 0) => {
    const a = cx - rx + mete, b = cx + rx - mete, k = (b - a) * 0.2;
    const ya = cy + inclina + dy, yb = cy - inclina + dy;
    return `M${n(a)} ${n(ya)}C${n(a + k)} ${n(ya + cuelga * 1.33)} ${n(b - k)} ${n(yb + cuelga * 1.33)} ${n(b)} ${n(yb)}`;
  };
  // Punto sobre ese mismo arco (t de 0 a 1)
  const punto = (cx, cy, rx, cuelga, inclina, t) => {
    const a = cx - rx, b = cx + rx, k = (b - a) * 0.2, ya = cy + inclina, yb = cy - inclina, u = 1 - t;
    return [
      u ** 3 * a + 3 * u * u * t * (a + k) + 3 * u * t * t * (b - k) + t ** 3 * b,
      u ** 3 * ya + 3 * u * u * t * (ya + cuelga * 1.33) + 3 * u * t * t * (yb + cuelga * 1.33) + t ** 3 * yb,
    ];
  };

  /* ---------- Pastel: vueltas de masa con azúcar ---------- */
  function vuelta(cx, cy, rx, ancho, semilla, cuelga = 26) {
    const r = azarFijo(semilla), inc = -7;
    let s = rollo(arco(cx, cy, rx, cuelga, inc), ancho, MASA);
    s += `<path d="${arco(cx, cy, rx, cuelga, inc, ancho * 0.31, 9)}" stroke="${MASA_OSCURA}" stroke-width="${n(ancho * 0.3)}" opacity=".55"/>`;
    s += `<path d="${arco(cx, cy, rx, cuelga, inc, -ancho * 0.33, 14)}" stroke="${MASA_CLARA}" stroke-width="${n(ancho * 0.13)}" opacity=".9"/>`;
    let claro = "", oscuro = "";
    for (let i = 0; i < 150; i++) {
      const [x, y] = punto(cx, cy, rx + ancho * 0.28, cuelga, inc, 0.02 + r() * 0.96);
      const yy = y + (r() - 0.5) * ancho * 0.74, t = 0.8 + r() * 1.1;
      const c = `M${n(x - t)} ${n(yy)}a${n(t)} ${n(t)} 0 1 0 ${n(t * 2)} 0a${n(t)} ${n(t)} 0 1 0 ${n(-t * 2)} 0`;
      if (i % 3) claro += c; else oscuro += c;
    }
    return s + `<path d="${claro}" fill="#f6d5a2" stroke="none"/><path d="${oscuro}" fill="#7c451f" stroke="none"/>`;
  }

  /* ---------- Untado que escurre por la orilla ---------- */
  function untado(id, cx, cy, rx) {
    const [color, luz] = UNTADOS[id] || UNTADOS.nutella, cuelga = 24, inc = -7;
    const gotas = [[0.06, 30], [0.2, 54], [0.33, 22], [0.47, 62], [0.6, 28], [0.74, 48], [0.88, 24]];
    const base = arco(cx, cy, rx, cuelga, inc);
    const tiras = gotas.map(([t, largo]) => {
      const [x, y] = punto(cx, cy, rx, cuelga, inc, t);
      return `M${n(x)} ${n(y)}v${largo}`;
    }).join("");
    const brillo = gotas.filter((_, i) => i % 2).map(([t, largo]) => {
      const [x, y] = punto(cx, cy, rx, cuelga, inc, t);
      return `M${n(x - 4)} ${n(y + largo * 0.45)}v${n(largo * 0.42)}`;
    }).join("");
    return `<g class="cae">
      <path d="${tiras}" stroke="${TINTA}" stroke-width="30"/><path d="${base}" stroke="${TINTA}" stroke-width="37"/>
      <path d="${tiras}" stroke="${color}" stroke-width="21"/><path d="${base}" stroke="${color}" stroke-width="28"/>
      <path d="${brillo}${arco(cx, cy, rx, cuelga, inc, -7, 12)}" stroke="${luz}" stroke-width="4.5"/></g>`;
  }

  /* ---------- Helado suave ---------- */
  const PISOS = [ // [centro x, y desde la orilla, radio, grosor]
    [200, -20, 82, 62], [203, -66, 66, 56], [201, -108, 46, 50],
  ];
  function helado(orilla, temporada) {
    let s = "";
    PISOS.forEach(([x, dy, rx, g], i) => {
      const y = orilla + dy, d = arco(x, y, rx, 17, 9);
      s += rollo(d, g, "#ffffff");
      if (temporada) s += [-0.2, 0.24].map(f => `<path d="${arco(x, y, rx, 17, 9, g * f, 3)}" stroke="#d5303a" stroke-width="${n(g * 0.2)}"/>`).join("");
      s += `<path d="${arco(x, y, rx, 17, 9, g * 0.38, 12)}" stroke="#c9b9c1" stroke-width="${n(g * 0.14)}" opacity=".85"/>`;
      s += `<path d="${arco(x, y, rx, 17, 9, g * 0.02, 20 + i * 4)}" stroke="#ddd0d6" stroke-width="3.4"/>`;
    });
    const y = orilla - 126;
    const punta = `M160 ${y}C158 ${y - 34} 190 ${y - 42} 200 ${y - 62}C207 ${y - 77} 202 ${y - 92} 212 ${y - 104}C220 ${y - 84} 238 ${y - 66} 242 ${y - 38}C245 ${y - 16} 240 ${y - 4} 236 ${y + 2}C214 ${y + 18} 178 ${y + 18} 160 ${y}Z`;
    s += `<path d="${punta}" fill="#fff" stroke="${TINTA}" stroke-width="4.6"/>`;
    if (temporada) s += `<path d="M168 ${y - 4}C176 ${y - 28} 206 ${y - 34} 214 ${y - 66}M196 ${y + 6}C216 ${y - 4} 230 ${y - 18} 231 ${y - 44}" stroke="#d5303a" stroke-width="9"/>`;
    s += `<path d="M184 ${y + 1}C206 ${y - 6} 222 ${y - 26} 217 ${y - 56}" stroke="#ddd0d6" stroke-width="3.4"/>`;
    return s;
  }

  /* ---------- Fruta ---------- */
  const fresa = (x, y, giro, esc = 1) => `<g transform="translate(${x} ${y}) rotate(${giro}) scale(${esc})">
    <path d="M0 34C-26 22-34-2-26-20C-18-34-5-32 0-25C5-32 18-34 26-20C34-2 26 22 0 34Z" fill="#d4222f" stroke="${TINTA}" stroke-width="4.6"/>
    <path d="M0 23C-16 13-20-3-14-14C-9-21-2-18 0-13C2-18 9-21 14-14C20-3 16 13 0 23Z" fill="#f58a80"/>
    <path d="M0 14C-7 7-8-1-5-7C-2-10 2-10 5-7C8-1 7 7 0 14Z" fill="#fff0ea"/>
    <path d="M-20-8v3M20-8v3M-17 7l1 3M17 7l-1 3M-8 21l1 2M8 21l-1 2" stroke="#ffe3a8" stroke-width="2.6"/></g>`;
  const durazno = (x, y, giro, esc = 1) => `<g transform="translate(${x} ${y}) rotate(${giro}) scale(${esc})">
    <path d="M-36 12C-38-26 36-30 37 10C37 18 30 19 24 14C10 4-10 4-23 15C-30 20-36 20-36 12Z" fill="#f9b233" stroke="${TINTA}" stroke-width="4.6"/>
    <path d="M-28 2C-24-18 22-21 28 0" stroke="#ffdc8c" stroke-width="6"/><path d="M-26 11C-12 0 12-1 26 9" stroke="#e07f22" stroke-width="4.4"/></g>`;
  function frutaAtras(frutas, orilla) {
    let s = "";
    if (frutas.includes("fresa")) s += fresa(300, orilla - 38, 28, 1.02);
    if (frutas.includes("durazno")) s += durazno(98, orilla - 36, -62, 1.05);
    return s ? `<g class="brinca">${s}</g>` : "";
  }
  function frutaFrente(frutas, orilla) {
    let s = "";
    if (frutas.includes("fresa")) s += fresa(276, orilla + 1, 12, 0.96);
    if (frutas.includes("durazno")) s += durazno(124, orilla + 4, -28, 0.98) + (frutas.length === 1 ? durazno(286, orilla - 12, 40, 0.9) : "");
    if (frutas.length === 1 && frutas[0] === "fresa") s += fresa(120, orilla - 4, -22, 0.82);
    return s ? `<g class="brinca">${s}</g>` : "";
  }

  /* ---------- Toppings ---------- */
  const chispa = color => `<rect x="-8" y="-3.2" width="16" height="6.4" rx="3.2" fill="${color}" stroke="${TINTA}" stroke-width="1.8"/>`;
  const PIEZAS = {
    "chispas-chocolate": () => chispa("#5b3222"),
    "chispas-colores": r => chispa(COLORES[Math.floor(r() * COLORES.length)]),
    "chispas-yogurt": () => `<path d="M-6-2C-5-8 4-8 6-3C9 2 5 7 0 7C-6 7-9 3-6-2Z" fill="#fff1cf" stroke="${TINTA}" stroke-width="2.2"/>`,
    nuez: () => `<path d="M-10 2L-7-7L1-9L10-3L8 6L-2 9Z" fill="#c98a49" stroke="${TINTA}" stroke-width="2.6"/><path d="M-4-2L4 1" stroke="#8a5526" stroke-width="2.4"/>`,
    almendra: () => `<path d="M-15 0C-9-9 8-9 16 0C8 8-9 8-15 0Z" fill="#f6e2bd" stroke="#7a4a21" stroke-width="2.8"/>`,
    "galleta-lotus": () => `<path d="M-9 4L-8-6L3-8L10-1L5 7Z" fill="#b96c2f" stroke="${TINTA}" stroke-width="2.4"/>`,
    oreo: () => `<path d="M-10 3L-6-8L6-7L10 2L2 8Z" fill="#2d2527" stroke="${TINTA}" stroke-width="2"/><path d="M-4 1L5-2" stroke="#fff" stroke-width="3.6"/>`,
    bomboncitos: () => `<path d="M-11-9H9V9H-11Z" fill="#fff" stroke="${TINTA}" stroke-width="2.8"/><path d="M-11-9L-5-15H15L9-9ZM9-9L15-15V3L9 9Z" fill="#5b3222" stroke="${TINTA}" stroke-width="2.8"/>`,
  };
  const GRANDES = {
    "galleta-lotus": (x, y) => `<g transform="translate(${x} ${y}) rotate(17)"><path d="M-23-44H23V34H-23Z" fill="#c47833" stroke="${TINTA}" stroke-width="4.6" stroke-dasharray="none"/><path d="M-14-34H14M-14 22H14M-12-20V10M12-20V10" stroke="#8d4d1c" stroke-width="3.4"/></g>`,
    oreo: (x, y) => `<g transform="translate(${x} ${y}) rotate(14)"><circle r="33" fill="#2d2527" stroke="${TINTA}" stroke-width="4.6"/><circle r="24" stroke="#5c4d50" stroke-width="3" stroke-dasharray="5 6"/><path d="M-9-4H9M0-13V5" stroke="#5c4d50" stroke-width="3"/></g>`,
  };
  function lugares(orilla) { // sitios sobre el helado donde cae cada pieza
    const r = azarFijo(4127), sitios = [];
    PISOS.forEach(([x, dy, rx, g], p) => {
      const cuantos = [20, 15, 10][p];
      for (let i = 0; i < cuantos; i++) {
        const [a, b] = punto(x, orilla + dy, rx + g * 0.2, 17, 9, 0.03 + (0.94 * (i + r() * 0.8)) / cuantos);
        sitios.push([a, b + (r() - 0.56) * g * 0.72, r() * 180]);
      }
    });
    for (let i = 0; i < 6; i++) sitios.push([186 + r() * 42, orilla - 134 - r() * 44, r() * 180]);
    return sitios;
  }
  function toppings(lista, orilla) {
    if (!lista.length) return "";
    const r = azarFijo(977), todos = lugares(orilla);
    let s = "", i = 0;
    todos.forEach(([x, y, g], k) => {
      const id = lista[k % lista.length];
      const menudo = id.startsWith("chispas");
      if (!menudo && Math.floor(k / lista.length) % 2 && lista.length < 3) return; // las piezas grandes van más separadas
      s += `<g transform="translate(${n(x)} ${n(y)})"><g class="llueve" style="--i:${i++}"><g transform="rotate(${id === "bomboncitos" ? n((g % 40) - 20) : n(g)})">${PIEZAS[id] ? PIEZAS[id](r) : ""}</g></g></g>`;
    });
    return s;
  }
  function piezasGrandes(lista, orilla) {
    const lados = [[272, orilla - 118], [128, orilla - 108]];
    return lista.filter(id => GRANDES[id]).slice(0, 2)
      .map((id, i) => `<g class="brinca">${GRANDES[id](...lados[i])}</g>`).join("");
  }

  /* ---------- Vaso de cartón ---------- */
  function vaso() {
    const frente = "M62 338C62 338 96 432 200 434C304 432 338 338 338 338L296 604C294 618 284 622 270 623C224 627 176 627 130 623C116 622 106 618 104 604Z";
    return `<path d="${frente}" fill="${KRAFT}" stroke="${TINTA}" stroke-width="6.4"/>
      <path d="M329 368L292 602C290 613 283 617 270 618C252 620 236 620 222 620C262 606 276 560 288 500C296 456 312 414 329 368Z" fill="${KRAFT_OSCURO}" opacity=".6"/>
      <path d="M69 356C84 398 122 440 200 442C278 440 316 398 331 356" stroke="#f0cda6" stroke-width="5"/>
      <g class="impreso" fill="${TINTA}" stroke="none"><use href="#s-pastel" x="170" y="458" width="56" height="78"/><use href="#s-palabra" x="126" y="541" width="148" height="33"/></g>`;
  }

  /* ---------- Árbol de Navidad: el pastel en espiral, con glaseado y esferas ---------- */
  function arbol() {
    const pisos = [[508, 150, 68], [442, 129, 64], [380, 107, 60], [323, 85, 55], [272, 63, 50], [227, 42, 44], [188, 21, 38]];
    let s = `<path d="M182 520H238V640H182Z" fill="#e9c593" stroke="${TINTA}" stroke-width="6"/><path d="M197 560V640M222 560V640" stroke="#c4935a" stroke-width="4"/>`;
    pisos.forEach(([y, rx, g], i) => {
      const cuelga = rx * 0.21, inc = -7;
      s += vuelta(210, y, rx, g, 211 + i * 53, cuelga);
      const nieve = arco(210, y, rx, cuelga, inc, -g * 0.3, 2);
      const gotas = [0.08, 0.24, 0.41, 0.6, 0.78, 0.93].map((t, k) => {
        const [x, yy] = punto(210, y, rx, cuelga, inc, t);
        return `M${n(x)} ${n(yy - g * 0.3)}v${n(g * [0.34, 0.5, 0.26, 0.46, 0.3, 0.4][(k + i) % 6])}`;
      }).join("");
      const a = g * 0.36, b = g * 0.2;
      s += `<path d="${gotas}" stroke="${TINTA}" stroke-width="${n(b + 9)}"/><path d="${nieve}" stroke="${TINTA}" stroke-width="${n(a + 9)}"/><path d="${gotas}" stroke="#fff" stroke-width="${n(b)}"/><path d="${nieve}" stroke="#fff" stroke-width="${n(a)}"/>`;
    });
    [[0, 0.16], [0, 0.5], [0, 0.84], [1, 0.32], [1, 0.69], [2, 0.12], [2, 0.5], [2, 0.88], [3, 0.3], [3, 0.72], [4, 0.5], [5, 0.24]].forEach(([p, t], i) => {
      const [y, rx, g] = pisos[p], [x, yy] = punto(210, y, rx, rx * 0.21, -7, t), r = n(12.5 - p * 0.9);
      s += `<g transform="translate(${n(x)} ${n(yy + g * 0.2)})"><circle r="${r}" fill="${i % 3 === 1 ? "#ffffff" : "#d5303a"}" stroke="${TINTA}" stroke-width="4.6"/><path d="M${n(-r * 0.45)} ${n(-r * 0.2)}A${n(r * 0.5)} ${n(r * 0.5)} 0 0 1 ${n(-r * 0.05)} ${n(-r * 0.52)}" stroke="${i % 3 === 1 ? "#e3cdd4" : "#ff9a9c"}" stroke-width="3.4"/></g>`;
    });
    const picos = Array.from({ length: 10 }, (_, i) => {
      const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 23 : 52;
      return `${n(207 + r * Math.cos(a))} ${n(140 + r * Math.sin(a))}`;
    }).join("L");
    s += `<path d="M${picos}Z" fill="#ffd055" stroke="${TINTA}" stroke-width="6"/><path d="M197 112L202 128M187 132L196 136" stroke="#fff1bd" stroke-width="5"/>`;
    return `<g fill="none" stroke-linecap="round" stroke-linejoin="round">${s}</g>`;
  }

  function vortice({ tamano = "original", untado: unt = "nutella", frutas = [], toppings: tops = [], temporada = false }) {
    const baby = tamano === "baby";
    const orilla = baby ? 318 : 190; // altura de la orilla del pastel
    const vueltas = baby ? [[378, 96], [330, 112]] : [[384, 95], [328, 111], [270, 116], [212, 117]];
    const cuerpo = vueltas.map(([y, rx], i) => vuelta(200, y, rx, 52, 31 + i * 97)).join("");
    const fondo = `<path d="M66 344C96 306 304 306 334 344L318 420H82Z" fill="#8a6240"/>`;
    const boca = `<ellipse cx="200" cy="${orilla}" rx="122" ry="30" fill="${UNTADOS[unt] ? UNTADOS[unt][0] : "#4f2a1c"}" stroke="${TINTA}" stroke-width="5"/>`;
    const arriba = `${frutaAtras(frutas, orilla)}${piezasGrandes(tops, orilla)}${helado(orilla, temporada)}${toppings(tops, orilla)}`;
    return `<g fill="none" stroke-linecap="round" stroke-linejoin="round" ${baby ? 'transform="translate(200 626) scale(.8) translate(-200 -626)"' : ""}>
      <ellipse cx="200" cy="626" rx="128" ry="9" fill="${TINTA}" opacity=".2"/>
      ${fondo}${boca}${cuerpo}<g>${arriba}</g>${untado(unt, 200, orilla + 6, 116)}${frutaFrente(frutas, orilla)}${vaso()}</g>`;
  }

  const soloHelado = temporada => `<g fill="none" stroke-linecap="round" stroke-linejoin="round">${helado(190, temporada)}</g>`;
  return { vortice, arbol, helado: soloHelado };
})();
