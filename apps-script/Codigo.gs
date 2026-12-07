/**
 * Apps Script del punto de venta Vórtice.
 *
 * Organización de los datos:
 *  - Este archivo (donde vive el script) es el ARCHIVO MAESTRO: guarda el Inventario.
 *  - Cada mes se crea automáticamente un archivo nuevo "Vórtice - <Mes> <Año>"
 *    en la misma carpeta de Drive, con:
 *      · una pestaña de ventas por semana (lunes a domingo), ej. "Semana 2 (07-13 Dic)"
 *      · una pestaña "Gastos" con todos los gastos del mes
 *
 * Clave de acceso (opcional, recomendada):
 *  Configuración del proyecto ⚙️ → Propiedades de la secuencia de comandos →
 *  agrega la propiedad CLAVE_ACCESO con la clave que quieras.
 *  Si no existe, el script funciona sin clave como antes.
 */

const HOJA_INVENTARIO = "Inventario";
const HOJA_GASTOS = "Gastos";
const ZONA_HORARIA = "America/Mexico_City";
const PREFIJO_ARCHIVO = "Vórtice - ";

const NOMBRES_MES = [
  "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
  "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"
];
const ABREV_MES = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];

const ENCABEZADOS_VENTAS = [
  "ID Venta",
  "Fecha y Hora",
  "Producto",
  "Base / Sabor",
  "Tamaño",
  "Fruta",
  "Topping / Extra",
  "Cantidad",
  "Precio Unitario",
  "Subtotal",
  "Método de Pago"
];

const ENCABEZADOS_GASTOS = [
  "ID Gasto",
  "Fecha y Hora",
  "Concepto",
  "Monto",
  "Método"
];

// ======================================================================
// CLAVE DE ACCESO
// ======================================================================

function claveValida(clave) {
  const claveGuardada = PropertiesService.getScriptProperties().getProperty("CLAVE_ACCESO");
  if (!claveGuardada) return true; // sin clave configurada: acceso libre
  return String(clave || "") === claveGuardada;
}

function respuestaClaveInvalida() {
  return responderJSON({
    status: "error",
    codigo: "CLAVE_INVALIDA",
    message: "Clave de acceso incorrecta."
  });
}

// ======================================================================
// FECHAS, SEMANAS Y ARCHIVO DEL MES
// ======================================================================

/** Partes de la fecha en la zona horaria de la tienda. diaSemana: 1 = lunes ... 7 = domingo */
function partesFecha(fecha) {
  return {
    anio: Number(Utilities.formatDate(fecha, ZONA_HORARIA, "yyyy")),
    mes: Number(Utilities.formatDate(fecha, ZONA_HORARIA, "M")),
    dia: Number(Utilities.formatDate(fecha, ZONA_HORARIA, "d")),
    diaSemana: Number(Utilities.formatDate(fecha, ZONA_HORARIA, "u"))
  };
}

/**
 * Nombre de la pestaña de la semana (lunes a domingo) dentro del mes.
 * Las semanas que cruzan de un mes a otro se recortan al mes, ej. "Semana 5 (29-31 Dic)".
 */
function nombreHojaSemana(fecha) {
  const p = partesFecha(fecha);
  const diasDelMes = new Date(p.anio, p.mes, 0).getDate();

  const inicio = Math.max(1, p.dia - (p.diaSemana - 1));
  const fin = Math.min(diasDelMes, p.dia + (7 - p.diaSemana));

  // Día de la semana del día 1 del mes (0 = lunes ... 6 = domingo)
  const diaSemanaDel1 = (((p.diaSemana - 1) - ((p.dia - 1) % 7)) + 7) % 7;
  const numSemana = Math.floor((p.dia - 1 + diaSemanaDel1) / 7) + 1;

  const dos = n => String(n).padStart(2, "0");
  return `Semana ${numSemana} (${dos(inicio)}-${dos(fin)} ${ABREV_MES[p.mes - 1]})`;
}

/**
 * Devuelve el archivo de Sheets del mes de `fecha`.
 * Si no existe y crearSiFalta es true, lo crea en la carpeta del archivo maestro.
 */
function obtenerArchivoDelMes(fecha, crearSiFalta) {
  const props = PropertiesService.getScriptProperties();
  const p = partesFecha(fecha);
  const propiedad = `ARCHIVO_${p.anio}-${String(p.mes).padStart(2, "0")}`;

  const idGuardado = props.getProperty(propiedad);
  if (idGuardado) {
    try {
      if (!DriveApp.getFileById(idGuardado).isTrashed()) {
        return SpreadsheetApp.openById(idGuardado);
      }
    } catch (e) {
      // El archivo se borró o ya no se puede abrir: se crea uno nuevo abajo
    }
  }

  if (!crearSiFalta) return null;

  const maestro = SpreadsheetApp.getActiveSpreadsheet();
  const nuevo = SpreadsheetApp.create(`${PREFIJO_ARCHIVO}${NOMBRES_MES[p.mes - 1]} ${p.anio}`);
  nuevo.setSpreadsheetTimeZone(ZONA_HORARIA);
  nuevo.setSpreadsheetLocale(maestro.getSpreadsheetLocale());

  // Mover el archivo nuevo a la misma carpeta que el maestro
  const carpetas = DriveApp.getFileById(maestro.getId()).getParents();
  if (carpetas.hasNext()) {
    DriveApp.getFileById(nuevo.getId()).moveTo(carpetas.next());
  }

  // La hoja inicial del archivo nuevo se convierte en la de Gastos del mes
  const hojaGastos = nuevo.getSheets()[0];
  hojaGastos.setName(HOJA_GASTOS);
  prepararHoja(hojaGastos, ENCABEZADOS_GASTOS);

  props.setProperty(propiedad, nuevo.getId());
  return nuevo;
}

/** Pone encabezados y deja la columna de fecha como texto para que Sheets no la reinterprete */
function prepararHoja(hoja, encabezados) {
  hoja.getRange(1, 1, 1, encabezados.length).setValues([encabezados]).setFontWeight("bold");
  hoja.setFrozenRows(1);
  hoja.getRange("B:B").setNumberFormat("@");
}

function obtenerHojaSemana(archivo, fecha, crearSiFalta) {
  const nombre = nombreHojaSemana(fecha);
  let hoja = archivo.getSheetByName(nombre);
  if (!hoja && crearSiFalta) {
    hoja = archivo.insertSheet(nombre, archivo.getSheets().length);
    prepararHoja(hoja, ENCABEZADOS_VENTAS);
  }
  return hoja;
}

function obtenerHojaGastos(archivo, crearSiFalta) {
  let hoja = archivo.getSheetByName(HOJA_GASTOS);
  if (!hoja && crearSiFalta) {
    hoja = archivo.insertSheet(HOJA_GASTOS, 0);
    prepararHoja(hoja, ENCABEZADOS_GASTOS);
  }
  return hoja;
}

// ======================================================================
// UTILIDADES DE LECTURA
// ======================================================================

/** Extrae solo los números del ID (ej. "V-30" -> 30, 1 -> 1) */
function limpiarNumeroId(valor) {
  if (typeof valor === "number") return valor;
  const match = String(valor).match(/\d+/);
  return match ? parseInt(match[0], 10) : NaN;
}

/** Obtiene el formato 'DD/MM/YYYY' de cualquier texto o Date */
function obtenerFechaCorta(valor) {
  if (!valor) return "";

  if (valor instanceof Date && !isNaN(valor.getTime())) {
    return Utilities.formatDate(valor, ZONA_HORARIA, "dd/MM/yyyy");
  }

  const str = String(valor).trim();

  // "26/09/2026..." o "26/9/2026..."
  const matchNum = str.match(/(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})/);
  if (matchNum) {
    return `${matchNum[1].padStart(2, "0")}/${matchNum[2].padStart(2, "0")}/${matchNum[3]}`;
  }

  // "sábado, 26 de septiembre de 2026..."
  const meses = {
    "enero": "01", "febrero": "02", "marzo": "03", "abril": "04",
    "mayo": "05", "junio": "06", "julio": "07", "agosto": "08",
    "septiembre": "09", "octubre": "10", "noviembre": "11", "diciembre": "12"
  };
  const matchTexto = str.toLowerCase().match(/(\d{1,2})\s+de\s+([a-záéíóú]+)\s+de\s+(\d{4})/);
  if (matchTexto) {
    return `${matchTexto[1].padStart(2, "0")}/${meses[matchTexto[2]] || "01"}/${matchTexto[3]}`;
  }

  return "";
}

function aNumero(texto) {
  return parseFloat(String(texto).replace(/[^0-9.-]+/g, "")) || 0;
}

/** Busca el último ID válido de una hoja y devuelve el siguiente (se reinicia en 1 cada día) */
function siguienteIdDelDia(hoja, fechaHoyCorta) {
  const ultimaFila = hoja.getLastRow();
  if (ultimaFila > 1) {
    const valores = hoja.getRange(2, 1, ultimaFila - 1, 2).getDisplayValues();
    for (let i = valores.length - 1; i >= 0; i--) {
      const idNum = limpiarNumeroId(valores[i][0]);
      const fecha = obtenerFechaCorta(valores[i][1]);
      if (!isNaN(idNum) && fecha !== "") {
        return (fecha === fechaHoyCorta && idNum > 0) ? idNum + 1 : 1;
      }
    }
  }
  return 1;
}

/** Gastos registrados hoy en el archivo del mes */
function obtenerResumenGastosHoy(archivoMes, hoyCorta) {
  const resultado = { gastos: [], gastosEfectivo: 0, gastosTarjeta: 0, totalGastos: 0 };
  if (!archivoMes) return resultado;

  const hoja = obtenerHojaGastos(archivoMes, false);
  if (!hoja) return resultado;

  const ultimaFila = hoja.getLastRow();
  if (ultimaFila <= 1) return resultado;

  const valores = hoja.getRange(2, 1, ultimaFila - 1, 5).getDisplayValues();
  for (let i = 0; i < valores.length; i++) {
    if (obtenerFechaCorta(valores[i][1]) !== hoyCorta) continue;

    const monto = aNumero(valores[i][3]);
    const metodo = String(valores[i][4]).trim();
    const metodoLower = metodo.toLowerCase();

    if (metodoLower.includes("efectivo")) resultado.gastosEfectivo += monto;
    else if (metodoLower.includes("tarjeta")) resultado.gastosTarjeta += monto;
    resultado.totalGastos += monto;

    resultado.gastos.push({
      idGasto: valores[i][0],
      fechaHora: valores[i][1],
      concepto: String(valores[i][2]).trim(),
      monto: monto,
      metodo: metodo
    });
  }
  return resultado;
}

// ======================================================================
// GET: corte del día, gastos de hoy o inventario
// ======================================================================

function doGet(e) {
  const params = (e && e.parameter) ? e.parameter : {};
  if (!claveValida(params.clave)) return respuestaClaveInvalida();

  const ahora = new Date();
  const hoyCorta = Utilities.formatDate(ahora, ZONA_HORARIA, "dd/MM/yyyy");

  // Consultar no crea archivos: si aún no hay archivo del mes, todo está en 0
  const archivoMes = (params.accion === "gastosHoy" || params.accion === "corteHoy")
    ? obtenerArchivoDelMes(ahora, false)
    : null;

  // CASO 1: LISTA DE GASTOS DE HOY
  if (params.accion === "gastosHoy") {
    return responderJSON(obtenerResumenGastosHoy(archivoMes, hoyCorta));
  }

  // CASO 2: CORTE DE CAJA (VENTAS - GASTOS = NETO)
  if (params.accion === "corteHoy") {
    const resumen = {
      efectivo: 0, transferencia: 0, tarjeta: 0, totalGeneral: 0,
      gastosEfectivo: 0, gastosTarjeta: 0, totalGastos: 0,
      efectivoNeto: 0, tarjetaNeto: 0, totalNeto: 0
    };

    const hojaSemana = archivoMes ? obtenerHojaSemana(archivoMes, ahora, false) : null;
    if (hojaSemana && hojaSemana.getLastRow() > 1) {
      const valores = hojaSemana.getRange(2, 1, hojaSemana.getLastRow() - 1, 11).getDisplayValues();
      for (let i = 0; i < valores.length; i++) {
        if (obtenerFechaCorta(valores[i][1]) !== hoyCorta) continue;
        const subtotal = aNumero(valores[i][9]);
        const metodo = String(valores[i][10]).trim().toLowerCase();

        if (metodo.includes("efectivo")) resumen.efectivo += subtotal;
        else if (metodo.includes("transferencia")) resumen.transferencia += subtotal;
        else if (metodo.includes("tarjeta")) resumen.tarjeta += subtotal;
        resumen.totalGeneral += subtotal;
      }
    }

    const gastos = obtenerResumenGastosHoy(archivoMes, hoyCorta);
    resumen.gastosEfectivo = gastos.gastosEfectivo;
    resumen.gastosTarjeta = gastos.gastosTarjeta;
    resumen.totalGastos = gastos.totalGastos;

    resumen.efectivoNeto = resumen.efectivo - resumen.gastosEfectivo;
    resumen.tarjetaNeto = resumen.tarjeta - resumen.gastosTarjeta;
    resumen.totalNeto = resumen.totalGeneral - resumen.totalGastos;

    return responderJSON(resumen);
  }

  // CASO 3: INVENTARIO (vive en el archivo maestro)
  const maestro = SpreadsheetApp.getActiveSpreadsheet();
  let hojaInv = maestro.getSheetByName(HOJA_INVENTARIO);
  if (!hojaInv) hojaInv = inicializarHojaInventario(maestro);

  const datosInv = hojaInv.getDataRange().getValues();
  const inventario = { vortices: 0, cookies: 0, panMuerto: 0, bolsasHelado: 0 };
  for (let i = 0; i < datosInv.length; i++) {
    const clave = String(datosInv[i][0]).trim();
    if (inventario.hasOwnProperty(clave)) inventario[clave] = parseFloat(datosInv[i][1]) || 0;
  }
  inventario.croissants = inventario.panMuerto; // la fila "panMuerto" guarda los croissants
  return responderJSON(inventario);
}

// ======================================================================
// POST: registrar venta, actualizar stock o registrar gasto
// ======================================================================

function doPost(e) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(30000)) {
    return responderJSON({ status: "error", message: "El servidor está ocupado, intenta de nuevo." });
  }

  try {
    const rawData = JSON.parse(e.postData.contents);
    if (!claveValida(rawData.clave)) return respuestaClaveInvalida();

    const maestro = SpreadsheetApp.getActiveSpreadsheet();

    // ACCIÓN: ACTUALIZAR STOCK
    if (rawData.accion === "actualizarStock") {
      const stock = parseFloat(rawData.nuevoStock);
      if (isNaN(stock) || stock < 0) {
        return responderJSON({ status: "error", message: "Cantidad de stock inválida." });
      }
      actualizarStockDirecto(maestro, rawData.tipo, stock);
      return responderJSON({ status: "success" });
    }

    const ahora = new Date();
    const fechaHoyCorta = Utilities.formatDate(ahora, ZONA_HORARIA, "dd/MM/yyyy");
    const fechaHoraCompleta = Utilities.formatDate(ahora, ZONA_HORARIA, "dd/MM/yyyy HH:mm:ss");

    // ACCIÓN: REGISTRAR GASTO (pestaña Gastos del archivo del mes)
    if (rawData.accion === "registrarGasto") {
      const concepto = String(rawData.concepto || "").trim();
      const monto = parseFloat(rawData.monto);
      const metodo = String(rawData.metodo || "Efectivo").trim();

      if (!concepto || isNaN(monto) || monto <= 0) {
        return responderJSON({ status: "error", message: "Concepto o monto inválido." });
      }

      const archivoMes = obtenerArchivoDelMes(ahora, true);
      const hojaGastos = obtenerHojaGastos(archivoMes, true);
      const nuevoIdGasto = siguienteIdDelDia(hojaGastos, fechaHoyCorta);

      hojaGastos.appendRow([nuevoIdGasto, fechaHoraCompleta, concepto, monto, metodo]);
      return responderJSON({ status: "success", idGasto: nuevoIdGasto });
    }

    // ACCIÓN POR DEFECTO: REGISTRAR VENTA (pestaña de la semana en el archivo del mes)
    const items = rawData.items || [];
    if (items.length === 0) {
      return responderJSON({ status: "error", message: "La venta no tiene productos." });
    }

    const archivoMes = obtenerArchivoDelMes(ahora, true);
    const hojaSemana = obtenerHojaSemana(archivoMes, ahora, true);
    const nuevoIdVenta = siguienteIdDelDia(hojaSemana, fechaHoyCorta);

    const filas = items.map(it => [
      nuevoIdVenta,
      fechaHoraCompleta,
      it.producto || "",
      it.variante || "",
      it.tamano || "N/A",
      it.fruta || "N/A",
      it.toppingExtra || "N/A",
      Number(it.cantidad) || 1,
      Number(it.precioUnitario) || 0,
      Number(it.subtotal) || 0,
      rawData.metodoPago || "Efectivo"
    ]);

    hojaSemana.getRange(hojaSemana.getLastRow() + 1, 1, filas.length, ENCABEZADOS_VENTAS.length)
      .setValues(filas);

    if (rawData.descuentoInventario) {
      descontarStock(maestro, rawData.descuentoInventario);
    }

    return responderJSON({ status: "success", numOrden: nuevoIdVenta });

  } catch (err) {
    return responderJSON({ status: "error", message: err.toString() });
  } finally {
    lock.releaseLock();
  }
}

// ======================================================================
// INVENTARIO (archivo maestro)
// ======================================================================

function descontarStock(ss, desc) {
  const hojaInv = ss.getSheetByName(HOJA_INVENTARIO);
  if (!hojaInv) return;
  const datos = hojaInv.getDataRange().getValues();
  for (let i = 0; i < datos.length; i++) {
    const k = String(datos[i][0]).trim();
    const actual = parseFloat(datos[i][1]) || 0;
    if ((k === "vortices" || k === "vortice") && desc.reqVortices) {
      hojaInv.getRange(i + 1, 2).setValue(Math.max(0, actual - desc.reqVortices));
    } else if ((k === "cookies" || k === "cookie") && desc.reqGalletas) {
      hojaInv.getRange(i + 1, 2).setValue(Math.max(0, actual - desc.reqGalletas));
    } else if (k === "panMuerto" && (desc.reqCroissants || desc.reqPanMuerto)) {
      hojaInv.getRange(i + 1, 2).setValue(Math.max(0, actual - (desc.reqCroissants || desc.reqPanMuerto)));
    }
  }
}

function actualizarStockDirecto(ss, tipo, stock) {
  let hojaInv = ss.getSheetByName(HOJA_INVENTARIO);
  if (!hojaInv) hojaInv = inicializarHojaInventario(ss);
  // La página manda "croissant": se guarda en la fila "panMuerto", que es la que se lee
  const mapa = {
    vortice: "vortices",
    cookie: "cookies",
    croissant: "panMuerto",
    panMuerto: "panMuerto",
    bolsasHelado: "bolsasHelado"
  };
  const destino = mapa[tipo] || tipo;
  const datos = hojaInv.getDataRange().getValues();
  for (let i = 0; i < datos.length; i++) {
    if (String(datos[i][0]).trim() === destino) {
      hojaInv.getRange(i + 1, 2).setValue(stock);
      return;
    }
  }
  hojaInv.appendRow([destino, stock]);
}

function inicializarHojaInventario(ss) {
  const hoja = ss.insertSheet(HOJA_INVENTARIO);
  hoja.appendRow(["Item", "Stock"]);
  hoja.appendRow(["vortices", 0]);
  hoja.appendRow(["cookies", 0]);
  hoja.appendRow(["panMuerto", 0]);
  hoja.appendRow(["bolsasHelado", 0]);
  return hoja;
}

function responderJSON(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

// ======================================================================
// PRUEBA MANUAL: ejecútala desde el editor para autorizar los permisos
// de Drive y crear el archivo del mes actual.
// ======================================================================

function prepararMesActual() {
  const ahora = new Date();
  const archivo = obtenerArchivoDelMes(ahora, true);
  obtenerHojaSemana(archivo, ahora, true);
  Logger.log(`Archivo del mes: ${archivo.getName()} → ${archivo.getUrl()}`);
  Logger.log(`Pestaña de esta semana: ${nombreHojaSemana(ahora)}`);
}
