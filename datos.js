/* =====================================================================
   DATOS DE LA PÁGINA DE VÓRTICE
   Este es el único archivo que hay que editar para cambiar precios,
   productos, dirección, horario o WhatsApp.

   Reglas:
   - Los textos van entre comillas:  "así"
   - Los precios van sin comillas y sin signo de pesos:  85
   - No borres las comas del final de cada renglón.
   - Si dejas un dato vacío ("" o []), esa parte no aparece en la página.
   ===================================================================== */

const NEGOCIO = {
  // Ejemplo: "Av. Juárez 123, Centro, Puebla"
  direccion: "",

  // Enlace de Google Maps (en Maps: Compartir → Copiar vínculo)
  mapa: "",

  // Un renglón por horario. Ejemplo:
  // ["Lunes a viernes, de 12 a 9 pm", "Sábado y domingo, de 11 am a 10 pm"]
  horario: [],

  // Solo números: 52 y los 10 dígitos. Ejemplo: "522221234567"
  // Al ponerlo aparece el botón para pedir por WhatsApp.
  whatsapp: "",

  // Usuario de Instagram, sin la arroba
  instagram: "somosvorticemx",
};

/* ---------------------------------------------------------------------
   TEMPORADA
   Pasada la fecha "hasta", la sección navideña y el helado de temporada
   se quitan solos de la página. Formato: "año-mes-día".
   --------------------------------------------------------------------- */
const TEMPORADA = {
  hasta: "2027-01-06",
  titulo: "Bebidas navideñas",
  bebidas: [
    { nombre: "Noche de Nieve", detalle: "Horchata y chocolate blanco", precios: [["Caliente o fría", 85, 95], ["Frappé", 95, 105]] },
    { nombre: "Christmas Lotus", detalle: "Lotus y chocolate blanco", precios: [["Caliente o fría", 85, 95]] },
    { nombre: "Red Velvet Snow", detalle: "Red velvet y chocolate blanco", precios: [["Caliente o fría", 90, 100]] },
    { nombre: "Chocolate de Santa Claus", detalle: "Chocolate Abuelita y bombones", precios: [["Caliente", 55, 65]] },
    { nombre: "Santa Claus", detalle: "Chocolate blanco y mermelada de fresa", precios: [["Frappé", 90, 100]] },
    { nombre: "Grinch White Pistache", detalle: "", precios: [["Frappé", 95, 105]] },
  ],
  extraEspressoDoble: 15,
  heladoTemporada: 10,
};

/* ---------------------------------------------------------------------
   CREA TU VÓRTICE EN 5 PASOS
   --------------------------------------------------------------------- */
const VORTICE = {
  // Precio según el untado: "clasico" o "especial"
  precios: {
    clasico: { baby: 80, original: 110 },
    especial: { baby: 85, original: 120 },
  },
  untados: [
    { id: "lechera", nombre: "Lechera", precio: "clasico" },
    { id: "mermelada", nombre: "Mermelada de fresa", precio: "clasico" },
    { id: "abuelita", nombre: "Chocolate abuelita", precio: "clasico" },
    { id: "nutella", nombre: "Nutella", precio: "especial" },
    { id: "pistache", nombre: "Pistache", precio: "especial" },
    { id: "lotus", nombre: "Lotus", precio: "especial" },
  ],
  frutas: [
    { id: "fresa", nombre: "Fresa" },
    { id: "durazno", nombre: "Durazno en almíbar" },
  ],
  toppings: [
    { id: "chispas-chocolate", nombre: "Chispas de chocolate" },
    { id: "chispas-colores", nombre: "Chispas de colores" },
    { id: "chispas-yogurt", nombre: "Chispas de yogurt" },
    { id: "nuez", nombre: "Nuez trozada" },
    { id: "almendra", nombre: "Almendra fileteada" },
    { id: "galleta-lotus", nombre: "Galleta Lotus" },
    { id: "oreo", nombre: "Galleta Oreo" },
    { id: "bomboncitos", nombre: "Bomboncitos de chocolate" },
  ],
  frutaExtra: 10,
  toppingExtra: 10,
};

/* ---------------------------------------------------------------------
   RESTO DEL MENÚ
   --------------------------------------------------------------------- */
const MENU = {
  cookie: {
    precio: 70,
    detalle: "Dos galletas de chispas de chocolate con helado suave de yogurt griego.",
    incluye: "Incluye un topping: chispas de chocolate, chispas de colores, nuez trozada o almendra fileteada.",
    extras: [["Topping extra", 10]],
  },
  croissant: {
    precio: 95,
    detalle: "Croissant con helado suave de yogurt griego.",
    incluye: "Ármalo a tu gusto: elige untado, fruta y topping.",
    extras: [["Topping extra", 10]],
  },
  sundaesClasicos: {
    precio: 70,
    detalle: "Helado suave de yogurt griego, una fruta y una mermelada.",
    mermeladas: [["Fresa", "j-fresa"], ["Kiwi", "j-kiwi"], ["Maracuyá", "j-maracuya"], ["Moras", "j-moras"], ["Mango", "j-mango"]],
    frutas: [["Fresa", "fresa"], ["Durazno en almíbar", "durazno"]],
    extras: [["Topping extra", 10]],
  },
  sundaesEspeciales: {
    precio: 80,
    detalle: "Helado suave de yogurt griego con una combinación especial.",
    combinaciones: [
      ["Lotus con galleta Lotus", "esp-lotus"],
      ["Pistache con nuez", "esp-pistache"],
      ["Nutella con cookie", "esp-nutella"],
      ["Chocolate abuelita con bomboncitos de chocolate", "esp-abuelita"],
      ["Kinder Delice con Hershey's", "esp-kinder"],
    ],
    extras: [["Agrega fruta", 10], ["Topping extra", 10]],
  },
  // En frappés y cafés los precios van: chico, grande
  frappes: {
    grupos: [
      { titulo: "Cremosos", nota: "Preparados con leche", filas: [
        ["Chocolate, horchata, capuchino, cookies & cream", 70, 80],
        ["Vainilla francesa, taro, matcha, pistache", 80, 90],
      ] },
      { titulo: "Frutales", nota: "Preparados con agua", filas: [
        ["Maracuyá, piña colada", 75, 85],
      ] },
    ],
    extras: [["Leche deslactosada", 5], ["Shot extra de espresso", 15]],
  },
  cafes: {
    filas: [["Capuchino", 50, 60], ["Latte", 50, 60], ["Americano", 40, 45]],
    nota: "¿Lo prefieres frío? Pídelo con hielo.",
    extras: [["Leche deslactosada", 5], ["Shot extra de espresso", 15]],
  },
  bebidas: [
    ["Coca-Cola regular, 355 ml", 35],
    ["Coca-Cola Light, 355 ml", 35],
    ["Agua natural, 600 ml", 15],
  ],
};
