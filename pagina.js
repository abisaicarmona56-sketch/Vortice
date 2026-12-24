/* =====================================================================
   COMPORTAMIENTO DE LA PÁGINA
   Los precios y textos del negocio están en datos.js, no aquí.
   ===================================================================== */
(() => {
  "use strict";

  const $ = (sel, base = document) => base.querySelector(sel);
  const $$ = (sel, base = document) => [...base.querySelectorAll(sel)];
  const quieto = matchMedia("(prefers-reduced-motion: reduce)");
  // Los textos de datos.js se escriben siempre como texto, nunca como código
  const t = texto => String(texto ?? "").replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const pesos = n => `$${Number(n).toLocaleString("es-MX")}`;
  const listar = nombres => nombres.length < 2 ? nombres.join("") : `${nombres.slice(0, -1).join(", ")} y ${nombres[nombres.length - 1]}`;
  const minuscula = s => s.charAt(0).toLowerCase() + s.slice(1);

  /* ---------- Portada: funciona aunque falle lo demás ---------- */
  (() => {
    const raiz = document.documentElement, portada = $(".portada");
    new IntersectionObserver(([e]) => raiz.classList.toggle("fuera", !e.isIntersecting), { rootMargin: "-120px 0px 0px" }).observe(portada);

    const cuadro = $(".cuadro"), columpio = $(".columpio"), nino = $(".nino"), pastel = $(".pastel"), sombra = $(".sombra");
    if (quieto.matches) return;

    // Tres resortes: giro del pastel, estirón del pastel y balanceo del niño
    const giro = { x: 0, v: 0, meta: 0 }, estiron = { x: 0, v: 0, meta: 0 }, nino_ = { x: 0, v: 0, meta: 0 };
    const LARGO = 720, EJE = 31; // largo e inclinación del pastel en unidades del logo
    let cuadroAnim = 0, antes = 0, unidad = 1, inclina = 0, agarre = null;

    const mide = () => {
      unidad = cuadro.clientWidth / 720;
      inclina = parseFloat(getComputedStyle(cuadro).getPropertyValue("--giro")) || 0;
      const a = ((EJE + inclina) * Math.PI) / 180;
      columpio.style.transformOrigin = `${(229 + Math.sin(a) * LARGO) * unidad}px ${(752 - Math.cos(a) * LARGO) * unidad}px`;
    };
    const resorte = (r, fuerza, freno, dt) => { r.v += (-fuerza * (r.x - r.meta) - freno * r.v) * dt; r.x += r.v * dt; };

    function paso(ahora) {
      let dt = Math.min(0.04, (ahora - antes) / 1000 || 0.016);
      antes = ahora;
      for (; dt > 0; dt -= 0.008) { // pasos chicos: el resorte no se dispara en teléfonos lentos
        const h = Math.min(dt, 0.008);
        resorte(giro, 46, 2.1, h);
        resorte(estiron, 190, 5.2, h);
        nino_.meta = -giro.x * 1.5 - giro.v * 0.16;
        resorte(nino_, 70, 3.4, h);
      }
      const a = ((EJE + inclina) * Math.PI) / 180, baja = estiron.x * LARGO * unidad;
      columpio.style.transform = `translate(${-Math.sin(a) * baja}px, ${Math.cos(a) * baja}px) rotate(${giro.x}deg)`;
      pastel.style.transform = `rotate(${inclina + EJE}deg) scale(${1 - estiron.x * 0.35}, ${1 + estiron.x}) rotate(${-EJE}deg)`;
      nino.style.transform = `rotate(${nino_.x}deg)`;
      sombra.style.transform = `translateX(${-giro.x * 5 * unidad}px) scale(${1 + estiron.x * 1.6})`;
      const mueve = agarre || [giro, estiron, nino_].some((r, i) => Math.abs(r.v) > (i === 1 ? 0.002 : 0.06) || Math.abs(r.x - r.meta) > (i === 1 ? 0.0006 : 0.03));
      cuadroAnim = mueve ? requestAnimationFrame(paso) : 0;
    }
    const arranca = () => { if (!cuadroAnim) { antes = performance.now(); cuadroAnim = requestAnimationFrame(paso); } };

    addEventListener("resize", () => { mide(); arranca(); });
    mide();

    // Al abrir la página cae de golpe y rebota
    giro.x = 5; estiron.x = -0.16; arranca();

    // Se puede jalar con el dedo o el ratón
    [nino, pastel].forEach(el => el.addEventListener("pointerdown", e => {
      agarre = { id: e.pointerId, x: e.clientX, y: e.clientY };
      el.setPointerCapture(e.pointerId);
      cuadro.classList.add("agarrado");
      arranca();
    }));
    const acota = (v, m) => Math.max(-m, Math.min(m, v));
    columpio.addEventListener("pointermove", e => {
      if (!agarre || e.pointerId !== agarre.id) return;
      giro.meta = acota(-(e.clientX - agarre.x) / (9 * unidad), 15);
      estiron.meta = acota((e.clientY - agarre.y) / (LARGO * 1.7 * unidad), 0.15);
    });
    const suelta = e => {
      if (!agarre || e.pointerId !== agarre.id) return;
      if (Math.abs(e.clientX - agarre.x) + Math.abs(e.clientY - agarre.y) < 6) { giro.v += 34; estiron.v += 0.9; } // un toque: empujón
      agarre = null; giro.meta = estiron.meta = 0;
      cuadro.classList.remove("agarrado");
    };
    columpio.addEventListener("pointerup", suelta);
    columpio.addEventListener("pointercancel", suelta);

    // Al deslizar la página se mece un poco por inercia
    let antesY = scrollY;
    addEventListener("scroll", () => {
      const d = acota(scrollY - antesY, 60); antesY = scrollY;
      if (scrollY > portada.offsetHeight) return;
      estiron.v += d * 0.0042; giro.v += d * 0.16; arranca();
    }, { passive: true });
  })();

  $(".esgrima").addEventListener("click", e => {
    const b = e.currentTarget;
    b.classList.remove("choque"); void b.offsetWidth; b.classList.add("choque");
  });

  /* ---------- Si datos.js tiene un error de escritura, se avisa sin dejar la página en blanco ---------- */
  if (typeof NEGOCIO === "undefined" || typeof MENU === "undefined") {
    $("#crea").hidden = true;
    $("#hojas").innerHTML = `<p class="sin-js">Estamos actualizando el menú. Mientras, búscanos en Instagram como <a href="https://www.instagram.com/somosvorticemx/">@somosvorticemx</a>.</p>`;
    console.error("Revisa datos.js: hay un error de escritura (una coma o una comilla de más o de menos).");
    return;
  }

  /* ---------- Temporada: se apaga sola después de la fecha ---------- */
  const [anio, mes, dia] = TEMPORADA.hasta.split("-").map(Number);
  const hayTemporada = new Date() < new Date(anio, mes - 1, dia + 1);
  $$("[data-temporada]").forEach(el => { el.hidden = !hayTemporada; });

  /* =================================================================
     CREA TU VÓRTICE
     ================================================================= */
  const estado = { tamano: "original", untado: "nutella", frutas: ["fresa"], temporada: false, toppings: ["chispas-chocolate"] };
  const TAMANOS = [
    { id: "original", nombre: "Original", detalle: "Nuestro tamaño original" },
    { id: "baby", nombre: "Baby", detalle: "La mitad del tamaño original" },
  ];
  const busca = (lista, id) => lista.find(x => x.id === id);
  const precioBase = (tamano = estado.tamano, untado = estado.untado) => VORTICE.precios[busca(VORTICE.untados, untado).precio][tamano];
  const extrasDe = (lista, precio) => Math.max(0, lista.length - 1) * precio;
  const total = () => precioBase() + extrasDe(estado.frutas, VORTICE.frutaExtra) + extrasDe(estado.toppings, VORTICE.toppingExtra) + (estado.temporada ? TEMPORADA.heladoTemporada : 0);

  const ficha = ({ tipo, grupo, id, nombre, detalle, imagen, nota, marcada }) => `
    <label class="ficha"><input type="${tipo}" name="${grupo}" value="${t(id)}" id="${grupo}-${t(id)}"${marcada ? " checked" : ""}>
      ${imagen}<span>${t(nombre)}${detalle ? `<span>${t(detalle)}</span>` : ""}</span>${nota === undefined ? "" : `<small data-nota="${t(id)}">${nota}</small>`}</label>`;
  const mini = (id, lado = 96) => `<img src="img/m-${t(id)}.webp" width="${lado}" height="${lado}" alt="" loading="lazy">`;

  const PASOS = [
    { corto: "Tamaño", titulo: "Elige tu tamaño", texto: "El precio cambia según el tamaño y el untado.", html: () => `<div class="fichas dos">${TAMANOS.map(x => ficha({
      tipo: "radio", grupo: "tamano", ...x, imagen: `<img class="vaso-${x.id}" src="img/${x.id}.webp" width="276" height="709" alt="" loading="lazy">`, nota: "", marcada: x.id === estado.tamano })).join("")}</div>` },
    { corto: "Untado", titulo: "Elige tu untado", texto: "Va por dentro y escurre por la orilla.", html: () => `<div class="fichas tres">${VORTICE.untados.map(x => ficha({
      tipo: "radio", grupo: "untado", ...x, imagen: mini(x.id), nota: "", marcada: x.id === estado.untado })).join("")}</div>` },
    { corto: "Fruta", titulo: "Elige una fruta", texto: `Una va incluida. Si quieres las dos, la segunda suma ${pesos(VORTICE.frutaExtra)}.`, html: () => `<div class="fichas dos-chicas">${VORTICE.frutas.map(x => ficha({
      tipo: "checkbox", grupo: "frutas", ...x, imagen: mini(x.id), nota: "", marcada: estado.frutas.includes(x.id) })).join("")}</div>` },
    { corto: "Helado", titulo: "Agregamos helado suave", texto: hayTemporada ? "Es de yogurt griego y va incluido. En esta temporada también puedes pedirlo navideño." : "Es de yogurt griego y va incluido.", html: () => `<div class="fichas dos-chicas">${ficha({
      tipo: "radio", grupo: "helado", id: "yogurt", nombre: "De yogurt griego", imagen: mini("helado"), nota: "Incluido", marcada: !estado.temporada })}${hayTemporada ? ficha({
      tipo: "radio", grupo: "helado", id: "temporada", nombre: "De temporada", imagen: `<svg viewBox="84 -48 232 268" width="96" height="96" aria-hidden="true">${DIBUJO.helado(true)}</svg>`, nota: `+${pesos(TEMPORADA.heladoTemporada)}`, marcada: estado.temporada }) : ""}</div>` },
    { corto: "Topping", titulo: "Elige un topping", texto: `Uno va incluido. Cada topping extra suma ${pesos(VORTICE.toppingExtra)}.`, html: () => `<div class="fichas">${VORTICE.toppings.map(x => ficha({
      tipo: "checkbox", grupo: "toppings", ...x, imagen: mini(x.id), nota: "", marcada: estado.toppings.includes(x.id) })).join("")}</div>` },
  ];

  const riel = $("#riel"), paneles = $("#paneles"), dibujo = $("#dibujo"), aviso = $("#aviso"), atras = $("#atras"), sigue = $("#sigue");
  let actual = 0;

  riel.innerHTML = PASOS.map((p, i) => `<li><button type="button" data-ir="${i}"><b>${i + 1}</b><span>${p.corto}</span></button></li>`).join("");
  paneles.innerHTML = PASOS.map((p, i) => `<fieldset class="panel" data-paso="${i}" aria-labelledby="paso-${i}"><h3 id="paso-${i}" tabindex="-1">${p.titulo}</h3><p>${p.texto}</p>${p.html()}</fieldset>`).join("") + `<div class="panel" data-paso="${PASOS.length}" id="nota"></div>`;

  const nombres = (lista, ids) => ids.map(id => busca(lista, id).nombre);
  function textoPedido() {
    const frutas = nombres(VORTICE.frutas, estado.frutas), tops = nombres(VORTICE.toppings, estado.toppings);
    return [
      `Vórtice ${busca(TAMANOS, estado.tamano).nombre} con ${busca(VORTICE.untados, estado.untado).nombre}`,
      `Fruta: ${frutas.length ? minuscula(listar(frutas)) : "sin fruta"}`,
      `Helado: ${estado.temporada ? "de temporada" : "de yogurt griego"}`,
      `Topping: ${tops.length ? minuscula(listar(tops)) : "sin topping"}`,
      `Total: ${pesos(total())}`,
    ].join("\n");
  }

  function pintaNota() {
    const renglones = [[`Vórtice ${busca(TAMANOS, estado.tamano).nombre}`, `Con ${busca(VORTICE.untados, estado.untado).nombre}`, pesos(precioBase())]];
    const conExtra = (lista, ids, precio, vacio) => ids.length
      ? ids.forEach((id, i) => renglones.push([busca(lista, id).nombre, "", i ? `+${pesos(precio)}` : "Incluido"]))
      : renglones.push([vacio, "", ""]);
    conExtra(VORTICE.frutas, estado.frutas, VORTICE.frutaExtra, "Sin fruta");
    renglones.push(estado.temporada ? ["Helado de temporada", "", `+${pesos(TEMPORADA.heladoTemporada)}`] : ["Helado suave de yogurt griego", "", "Incluido"]);
    conExtra(VORTICE.toppings, estado.toppings, VORTICE.toppingExtra, "Sin topping");
    const wa = String(NEGOCIO.whatsapp || "").replace(/\D/g, "");
    $("#nota").innerHTML = `<div class="nota"><h3 id="paso-${PASOS.length}" tabindex="-1">Así quedó tu Vórtice</h3>
      <dl>${renglones.map(([a, b, c]) => `<div><dt>${t(a)}${b ? `<span>${t(b)}</span>` : ""}</dt><dd>${c}</dd></div>`).join("")}
      <div class="suma"><dt>Total</dt><dd>${pesos(total())}</dd></div></dl>
      <p>Enseña esta nota en el mostrador para pedirlo.</p>
      <div class="nota-acciones">${wa ? `<a class="boton negro" href="https://wa.me/${wa}?text=${encodeURIComponent(`Hola, quiero pedir:\n${textoPedido()}`)}">Pedir por WhatsApp</a>` : ""}
      <button class="boton ${wa ? "linea" : "negro"}" type="button" id="copiar">Copiar pedido</button>
      <button class="boton linea" type="button" id="otro">Armar otro</button></div></div>`;
  }

  function pinta(cambio) {
    dibujo.innerHTML = DIBUJO.vortice(estado);
    dibujo.setAttribute("class", cambio && !quieto.matches ? `cambia-${cambio}` : "");
    if (cambio && cambio !== "remolino") { void dibujo.getBoundingClientRect(); dibujo.classList.add("rebota"); }
    const frutas = nombres(VORTICE.frutas, estado.frutas), tops = nombres(VORTICE.toppings, estado.toppings);
    $("#total").textContent = pesos(total());
    $("#resumen").textContent = `${busca(TAMANOS, estado.tamano).nombre} con ${busca(VORTICE.untados, estado.untado).nombre}${[...frutas, ...tops].length ? `, ${listar([...frutas, ...tops].map(minuscula))}` : ""}`;
    // Precios junto a cada opción
    const pon = (grupo, id, texto) => { const s = $(`#${grupo}-${id}`)?.closest(".ficha").querySelector("[data-nota]"); if (s) s.textContent = texto; };
    TAMANOS.forEach(x => pon("tamano", x.id, pesos(precioBase(x.id))));
    VORTICE.untados.forEach(x => pon("untado", x.id, pesos(precioBase(estado.tamano, x.id))));
    const notas = (grupo, lista, ids, precio) => lista.forEach(x => pon(grupo, x.id, ids[0] === x.id || !ids.length ? "Incluido" : `+${pesos(precio)}`));
    notas("frutas", VORTICE.frutas, estado.frutas, VORTICE.frutaExtra);
    notas("toppings", VORTICE.toppings, estado.toppings, VORTICE.toppingExtra);
    pintaNota();
  }

  function ve(i, enfoca = true) {
    actual = Math.max(0, Math.min(PASOS.length, i));
    $$(".panel", paneles).forEach(p => { p.hidden = Number(p.dataset.paso) !== actual; });
    $$("button", riel).forEach((b, k) => { if (k === actual) b.setAttribute("aria-current", "step"); else b.removeAttribute("aria-current"); });
    atras.disabled = actual === 0;
    sigue.hidden = actual === PASOS.length;
    sigue.textContent = actual === PASOS.length - 1 ? "Ver mi Vórtice" : "Siguiente";
    // Las fotos de este paso y del siguiente se piden de una vez, para que no aparezcan tarde
    $$(`[data-paso="${actual}"] img, [data-paso="${actual + 1}"] img`, paneles).forEach(img => { img.loading = "eager"; });
    if (!enfoca) return;
    const armador = $("#armador");
    if (armador.getBoundingClientRect().top < $(".barra").offsetHeight) armador.scrollIntoView({ behavior: quieto.matches ? "auto" : "smooth" });
    $(`#paso-${actual}`).focus({ preventScroll: true });
  }

  $("#armador").addEventListener("change", e => {
    const { name, value, checked } = e.target;
    if (name === "tamano" || name === "untado") estado[name] = value;
    else if (name === "helado") estado.temporada = value === "temporada";
    else if (name === "frutas" || name === "toppings") estado[name] = checked ? [...estado[name], value] : estado[name].filter(x => x !== value);
    else return;
    pinta({ frutas: "fruta", toppings: "topping", untado: "untado" }[name] || "tamano");
    aviso.textContent = `Total ${pesos(total())}`;
  });
  $("#armador").addEventListener("submit", e => e.preventDefault());
  riel.addEventListener("click", e => { const b = e.target.closest("[data-ir]"); if (b) ve(Number(b.dataset.ir)); });
  atras.addEventListener("click", () => ve(actual - 1));
  sigue.addEventListener("click", () => ve(actual + 1));

  const marca = () => { // pasa el estado a las casillas
    $$("#paneles input").forEach(i => {
      i.checked = i.name === "helado" ? (i.value === "temporada") === estado.temporada : [].concat(estado[i.name]).includes(i.value);
    });
  };
  const alAzar = lista => lista[Math.floor(Math.random() * lista.length)].id;
  $("#azar").addEventListener("click", () => {
    const antes = JSON.stringify(estado);
    do {
      estado.tamano = Math.random() < 0.7 ? "original" : "baby";
      estado.untado = alAzar(VORTICE.untados);
      estado.frutas = [alAzar(VORTICE.frutas)];
      estado.toppings = [...new Set([alAzar(VORTICE.toppings), ...(Math.random() < 0.4 ? [alAzar(VORTICE.toppings)] : [])])];
      estado.temporada = hayTemporada && Math.random() < 0.25;
    } while (JSON.stringify(estado) === antes);
    marca();
    if (quieto.matches) pinta("");
    else { // gira como vórtice y cambia cuando queda de canto
      dibujo.setAttribute("class", ""); void dibujo.getBoundingClientRect(); dibujo.classList.add("remolino");
      setTimeout(() => { dibujo.innerHTML = DIBUJO.vortice(estado); }, 155);
      setTimeout(() => pinta(""), 640);
    }
    aviso.textContent = `${textoPedido().replace(/\n/g, ". ")}`;
  });

  $("#nota").addEventListener("click", async e => {
    if (e.target.id === "otro") {
      Object.assign(estado, { tamano: "original", untado: "nutella", frutas: ["fresa"], temporada: false, toppings: ["chispas-chocolate"] });
      marca(); pinta("tamano"); ve(0);
    }
    if (e.target.id === "copiar") {
      const boton = e.target;
      try {
        await navigator.clipboard.writeText(textoPedido());
        boton.textContent = "Pedido copiado"; aviso.textContent = "Pedido copiado";
        setTimeout(() => { if (boton.isConnected) boton.textContent = "Copiar pedido"; }, 2200);
      } catch { // sin permiso para copiar: se muestra el texto ya seleccionado
        if (!$("#nota textarea")) {
          boton.closest(".nota").insertAdjacentHTML("beforeend", `<textarea id="texto-pedido" readonly aria-label="Tu pedido, listo para copiar">${t(textoPedido())}</textarea>`);
        }
        $("#nota textarea").select();
      }
    }
  });

  pinta(""); ve(0, false);

  /* =================================================================
     MENÚ
     ================================================================= */
  const foto = (archivo, ancho, alto, texto, clase = "") => `<img class="foto ${clase}" src="img/${archivo}.webp" width="${ancho}" height="${alto}" alt="${t(texto)}" loading="lazy">`;
  const extras = lista => `<p class="extras">${lista.map(([n, p]) => `<span>${t(n)} <b>+${pesos(p)}</b></span>`).join("")}</p>`;
  const tabla = (columnas, filas, titulo) => `<table class="tabla"><thead><tr><th scope="col">${titulo ? t(titulo) : `<span class="oculto">Producto</span>`}</th>${columnas.map(c => `<th scope="col">${t(c)}</th>`).join("")}</tr></thead>
    <tbody>${filas.map(([n, ...p]) => `<tr><th scope="row">${t(n)}</th>${p.map(x => `<td>${pesos(x)}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
  const conFoto = lista => lista.map(([n, img]) => `<li><img src="img/m-${t(img)}.webp" width="66" height="66" alt="" loading="lazy"><span>${t(n)}</span></li>`).join("");
  const HOJAS = [];
  const hoja = (clase, titulo, html) => {
    HOJAS.push([clase, titulo]);
    return `<article class="hoja h-${clase}" id="${clase}"><h3>${t(titulo)}</h3>${html}</article>`;
  };
  const conPrecio = (m, imagen) => `<div class="fila-foto"><b class="precio">${pesos(m.precio)}</b>${imagen}</div><p>${t(m.detalle)}</p><p class="chica">${t(m.incluye)}</p>${extras(m.extras)}`;

  const porPrecio = clave => VORTICE.untados.filter(u => u.precio === clave).map(u => u.nombre);
  const filasVortice = ["clasico", "especial"].map(k => [listar(porPrecio(k).map((n, i) => (i ? minusculaSiComun(n) : n))), VORTICE.precios[k].baby, VORTICE.precios[k].original]);
  function minusculaSiComun(n) { return /^(Mermelada|Chocolate)/.test(n) ? minuscula(n) : n; }

  $("#hojas").innerHTML = [
    hoja("vortice", "Vórtice", `<div class="cuerpo">${tabla(["Baby", "Original"], filasVortice, "Untado")}
      <div class="pie-hoja">${extras([["Topping extra", VORTICE.toppingExtra], ["Fruta extra", VORTICE.frutaExtra]])}<a class="boton negro" href="#crea">Crea tu Vórtice</a></div></div>
      ${foto("baby", 245, 625, "Vórtice Baby en vaso de cartón con helado", "f-baby")}${foto("original", 276, 709, "Vórtice Original en vaso de cartón con helado y fresa", "f-original")}`),
    hoja("cookie", "Cookie Sandwich", conPrecio(MENU.cookie, `<img src="img/cookie.webp" width="533" height="401" alt="Cookie Sandwich de galletas con chispas de chocolate y helado" loading="lazy">`)),
    hoja("croissant", "Ice Croissant", conPrecio(MENU.croissant, `<img src="img/croissant.webp" width="963" height="524" alt="Ice Croissant con fresas y chocolate" loading="lazy">`)),
    hoja("sundaes", "Sundaes", `${foto("sundae", 781, 1268, "Sundae especial con chocolate, fresas y helado")}
      <div class="mitad"><h4>Clásicos</h4><b class="precio">${pesos(MENU.sundaesClasicos.precio)}</b><p>${t(MENU.sundaesClasicos.detalle)}</p>
        <h5>Elige tu mermelada</h5><ul class="lista-fotos junta">${conFoto(MENU.sundaesClasicos.mermeladas)}</ul>
        <h5>Elige una fruta</h5><ul class="lista-fotos junta par">${conFoto(MENU.sundaesClasicos.frutas)}</ul>${extras(MENU.sundaesClasicos.extras)}</div>
      <div class="mitad"><h4>Especiales</h4><b class="precio">${pesos(MENU.sundaesEspeciales.precio)}</b><p>${t(MENU.sundaesEspeciales.detalle)}</p>
        <ul class="lista-fotos">${conFoto(MENU.sundaesEspeciales.combinaciones)}</ul>${extras(MENU.sundaesEspeciales.extras)}</div>`),
    hoja("frappes", "Frappés", `${foto("frappe", 631, 1121, "Frappé de taro en vaso con domo")}${MENU.frappes.grupos.map(g => `<div class="grupo"><h4>${t(g.titulo)}</h4><p class="chica">${t(g.nota)}</p>${tabla(["Chico", "Grande"], g.filas)}</div>`).join("")}${extras(MENU.frappes.extras)}`),
    hoja("cafes", "Cafés", `${foto("cafe", 429, 718, "Café en vaso con fajilla de Vórtice")}${tabla(["Chico", "Grande"], MENU.cafes.filas)}<p class="chica">${t(MENU.cafes.nota)}</p>${extras(MENU.cafes.extras)}`),
    hoja("bebidas", "Bebidas", `<ul>${MENU.bebidas.map(([n, p]) => `<li><span>${t(n)}</span><b>${pesos(p)}</b></li>`).join("")}</ul>`),
  ].join("");
  $("#categorias").innerHTML = HOJAS.map(([id, nombre]) => `<a href="#${id}">${t(nombre)}</a>`).join("");

  /* ---------- Temporada ---------- */
  if (hayTemporada) {
    $("#t-temporada").textContent = TEMPORADA.titulo;
    $("#navidad").innerHTML = `<ul class="navidad-lista">${TEMPORADA.bebidas.map(b => `<li><h3>${t(b.nombre)}</h3>${b.detalle ? `<p>${t(b.detalle)}</p>` : ""}${tabla(["Chico", "Grande"], b.precios)}</li>`).join("")}</ul>
      <div class="navidad-extra"><p><b>Helado de temporada +${pesos(TEMPORADA.heladoTemporada)}</b><br>En todos los productos que llevan helado.</p><p><b>Espresso doble +${pesos(TEMPORADA.extraEspressoDoble)}</b><br>Agrégalo a tu bebida navideña.</p></div>`;
    $("#arbol").innerHTML = DIBUJO.arbol();
  }

  /* ---------- Contacto: solo aparece lo que ya está en datos.js ---------- */
  const { direccion, mapa, horario, whatsapp, instagram } = NEGOCIO, wa = String(whatsapp || "").replace(/\D/g, "");
  const visita = direccion || (horario && horario.length);
  $("#datos").classList.toggle("visita", Boolean(visita));
  $("#datos").innerHTML = `<h2 id="t-contacto">${visita ? "Visítanos" : "Encuéntranos en Instagram"}</h2>
    ${visita ? "" : `<p>Escríbenos por ahí para saber dónde estamos y a qué hora abrimos.</p>`}
    ${visita ? `<dl>${direccion ? `<div><dt>Dirección</dt><dd>${t(direccion)}</dd></div>` : ""}${horario.length ? `<div><dt>Horario</dt>${horario.map(h => `<dd>${t(h)}</dd>`).join("")}</div>` : ""}</dl>` : ""}
    <a class="insta" href="https://www.instagram.com/${encodeURIComponent(instagram)}/">@${t(instagram)}</a>
    ${mapa || wa ? `<p class="acciones">${/^https:\/\//.test(mapa) ? `<a class="boton blanco" href="${t(mapa)}">Cómo llegar</a>` : ""}${wa ? `<a class="boton linea" href="https://wa.me/${wa}">Escribir por WhatsApp</a>` : ""}</p>` : ""}`;
})();
