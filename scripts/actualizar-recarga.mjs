// Descarga los puntos de recarga y sus tarifas de la API pública de Mapa Reve
// (MITECO y Red Eléctrica) y genera public/data/recarga.json.
// La clave se lee de la variable de entorno REVE_API_KEY y no se escribe en ningún archivo.
import { writeFile, readFile, mkdir } from "node:fs/promises";

const BASE = "https://www.mapareve.es/api/external/v1";
const KEY = process.env.REVE_API_KEY;
if (!KEY) {
  console.error("Falta la variable REVE_API_KEY");
  process.exit(1);
}

const SALIDA = "public/data/recarga.json";
const HISTORICO = "public/data/historico.json";
const POR_PAGINA = 100;        // máximo que admite la API
const PARALELO = 3;            // peticiones simultáneas
const MIN_UBICACIONES = 5000;  // si llegan menos, algo va mal y no se toca el archivo bueno
const ZONA = "Europe/Madrid";

const PROVINCIAS = {
  "01": "ARABA/ÁLAVA", "02": "ALBACETE", "03": "ALICANTE", "04": "ALMERÍA", "05": "ÁVILA",
  "06": "BADAJOZ", "07": "BALEARS (ILLES)", "08": "BARCELONA", "09": "BURGOS", "10": "CÁCERES",
  "11": "CÁDIZ", "12": "CASTELLÓN / CASTELLÓ", "13": "CIUDAD REAL", "14": "CÓRDOBA", "15": "CORUÑA (A)",
  "16": "CUENCA", "17": "GIRONA", "18": "GRANADA", "19": "GUADALAJARA", "20": "GIPUZKOA",
  "21": "HUELVA", "22": "HUESCA", "23": "JAÉN", "24": "LEÓN", "25": "LLEIDA",
  "26": "RIOJA (LA)", "27": "LUGO", "28": "MADRID", "29": "MÁLAGA", "30": "MURCIA",
  "31": "NAVARRA", "32": "OURENSE", "33": "ASTURIAS", "34": "PALENCIA", "35": "PALMAS (LAS)",
  "36": "PONTEVEDRA", "37": "SALAMANCA", "38": "SANTA CRUZ DE TENERIFE", "39": "CANTABRIA", "40": "SEGOVIA",
  "41": "SEVILLA", "42": "SORIA", "43": "TARRAGONA", "44": "TERUEL", "45": "TOLEDO",
  "46": "VALENCIA / VALÈNCIA", "47": "VALLADOLID", "48": "BIZKAIA", "49": "ZAMORA", "50": "ZARAGOZA",
  "51": "CEUTA", "52": "MELILLA",
};

const TIPOS = {
  IEC_62196_T2: "Tipo 2",
  IEC_62196_T2_COMBO: "CCS2",
  CHADEMO: "CHAdeMO",
  IEC_62196_T1: "Tipo 1",
  IEC_62196_T1_COMBO: "CCS1",
  DOMESTIC_F: "Schuko",
  TESLA_S: "Tesla",
  TESLA_R: "Tesla",
};

const AHORA = Date.now();
const HOY = new Intl.DateTimeFormat("en-CA", { timeZone: ZONA }).format(new Date()); // AAAA-MM-DD
const redondea = (n) => Math.round(n * 1000) / 1000;
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------- Llamadas a la API ----------
async function pedir(ruta) {
  let ultimo;
  for (let intento = 1; intento <= 4; intento++) {
    try {
      const res = await fetch(BASE + ruta, {
        headers: { "x-api-key": KEY, Accept: "application/json", "User-Agent": "mapfuel (github.com/alvaro-xv/gasolineras)" },
        signal: AbortSignal.timeout(120000),
      });
      if ([400, 401, 403, 429].includes(res.status)) {
        // Errores que no se arreglan reintentando (429 = límite por hora de la API)
        throw Object.assign(new Error(`HTTP ${res.status} en ${ruta}`), { fatal: true });
      }
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return {
        datos: await res.json(),
        paginas: Number(res.headers.get("total-pages")) || 1,
        total: Number(res.headers.get("total-count")) || null,
      };
    } catch (error) {
      if (error.fatal) throw error;
      ultimo = `${error.message}${error.cause?.code ? " (" + error.cause.code + ")" : ""}`;
      await dormir(5000 * intento);
    }
  }
  throw new Error(`${ruta}: ${ultimo}`);
}

async function descargarTodo(ruta, procesar) {
  const url = (p) => `${ruta}?limit=${POR_PAGINA}&page=${p}`;
  const primera = await pedir(url(1));
  procesar(primera.datos);
  console.log(`${ruta}: ${primera.total ?? "?"} elementos en ${primera.paginas} páginas`);

  let siguiente = 2;
  const trabajador = async () => {
    while (true) {
      const p = siguiente++;
      if (p > primera.paginas) return;
      procesar((await pedir(url(p))).datos);
      if (p % 50 === 0) console.log(`  ${ruta}: página ${p}/${primera.paginas}`);
    }
  };
  await Promise.all(Array.from({ length: PARALELO }, trabajador));
}

// ---------- Tarifas: precio de la energía vigente hoy, en €/kWh con IVA ----------
// Precio máximo creíble de la energía (€/kWh). Un conector figuraba con 38,5 €/kWh: error del operador.
const PRECIO_MAX_KWH = 2;
const tarifas = new Map(); // connector_id -> { precio, min, fijo, tiempo }

function resumirTarifas(tarifasConector) {
  const energia = [];
  let fijo = 0;
  let tiempo = false;
  for (const t of tarifasConector || []) {
    if (t.start_date_time && Date.parse(t.start_date_time) > AHORA) continue; // aún no vigente
    if (t.end_date_time && Date.parse(t.end_date_time) <= AHORA) continue;    // ya caducada
    for (const el of t.elements || []) {
      const r = el.restrictions || {};
      if (r.reservation) continue;                       // costes de reserva
      if (r.start_date && r.start_date > HOY) continue;  // fecha de inicio inclusiva
      if (r.end_date && r.end_date <= HOY) continue;     // fecha de fin exclusiva
      for (const c of el.price_components || []) {
        const base = Number(c.price);
        if (!Number.isFinite(base)) continue;
        const iva = Number(c.vat); // el precio de la API es sin IVA
        const precio = base * (1 + (Number.isFinite(iva) ? iva : 0) / 100);
        if (c.type === "ENERGY" && precio <= PRECIO_MAX_KWH) energia.push(precio); // descarta errores de datos
        else if (c.type === "FLAT") fijo = Math.max(fijo, precio);
        else if (c.type === "TIME" && precio > 0) tiempo = true;
      }
    }
  }
  if (!energia.length) return null;
  return { precio: redondea(Math.max(...energia)), min: redondea(Math.min(...energia)), fijo: redondea(fijo), tiempo };
}

function procesarTarifas(lista) {
  for (const item of lista) {
    const resumen = resumirTarifas(item.tariffs);
    if (resumen) tarifas.set(item.connector_id, resumen);
  }
}

// ---------- Ubicaciones ----------
const estaciones = new Map();

function limpiaOperador(nombre) {
  return (
    String(nombre || "")
      .replace(/[\s,]+(S\.?\s?R\.?\s?L\.?|S\.?\s?L\.?\s?U?\.?|S\.?\s?A\.?\s?U?\.?)$/i, "")
      .replace(/\s+/g, " ")
      .trim()
      .toUpperCase() || "OTRO"
  );
}

function procesarUbicaciones(lista) {
  for (const loc of lista) {
    if (estaciones.has(loc.id)) continue;
    const lat = parseFloat(loc.coordinates?.latitude);
    const lon = parseFloat(loc.coordinates?.longitude);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;

    const grupos = new Map();
    let puntos = 0;
    let potenciaMax = 0;
    for (const evse of loc.evses || []) {
      puntos++;
      for (const con of evse.connectors || []) {
        const kw = Math.round((Number(con.max_electric_power) || 0) / 100) / 10;
        potenciaMax = Math.max(potenciaMax, kw);
        const t = tarifas.get(con.id);
        const tipo = TIPOS[con.standard] || String(con.standard || "").replaceAll("_", " ");
        const clave = `${tipo}|${kw}|${t?.precio ?? ""}|${t?.min ?? ""}|${t?.fijo ?? ""}|${t?.tiempo ?? ""}`;
        const g = grupos.get(clave) || {
          tipo, kw, n: 0,
          precio: t?.precio ?? null, precioMin: t?.min ?? null,
          fijo: t?.fijo || 0, tiempo: Boolean(t?.tiempo),
        };
        g.n++;
        grupos.set(clave, g);
      }
    }
    if (!grupos.size) continue;

    const conectores = [...grupos.values()].sort((a, b) => b.kw - a.kw);
    const conPrecio = conectores.map((c) => c.precio).filter((p) => p !== null);
    estaciones.set(loc.id, {
      id: loc.id,
      rotulo: limpiaOperador(loc.cpo_name),
      nombre: loc.name || "",
      direccion: loc.address || "",
      municipio: loc.city || "",
      provincia: PROVINCIAS[loc.region] || "",
      cp: loc.postal_code || "",
      horario: loc.opening_times?.twentyfourseven ? "24 horas" : "No especificado",
      lat, lon,
      puntos,
      potenciaMax,
      conectores,
      // Precio de la energía más bajo entre los conectores de la ubicación (€/kWh con IVA)
      precios: { electrico: conPrecio.length ? Math.min(...conPrecio) : null },
    });
  }
}

// ---------- Estadísticas: resumen para la web y media diaria en el histórico ----------
// Clases de potencia por conector (kW desde, kW hasta sin incluir). Las mismas que usa la web.
const CLASES = {
  lenta: [0, 22],
  semi: [22, 50],
  rapida: [50, 150],
  ultra: [150, Infinity],
};

const media3 = (valores) => Math.round((valores.reduce((a, b) => a + b, 0) / valores.length) * 1000) / 1000;

function precioClase(estacion, [desde, hasta]) {
  const precios = estacion.conectores
    .filter((c) => c.precio !== null && c.precio > 0 && c.kw >= desde && c.kw < hasta)
    .map((c) => c.precio);
  return precios.length ? Math.min(...precios) : null;
}

async function guardarResumenEHistorico(lista) {
  const resumenDe = (s, precio) => ({
    id: s.id, rotulo: s.rotulo, municipio: s.municipio, provincia: s.provincia, precio,
  });
  const conPrecio = lista.filter((s) => s.precios.electrico !== null && s.precios.electrico > 0);
  if (!conPrecio.length) return;

  let barata = conPrecio[0], cara = conPrecio[0];
  for (const s of conPrecio) {
    if (s.precios.electrico < barata.precios.electrico) barata = s;
    if (s.precios.electrico > cara.precios.electrico) cara = s;
  }
  const porClase = {};
  for (const [clave, rango] of Object.entries(CLASES)) {
    const precios = lista.map((s) => precioClase(s, rango)).filter((p) => p !== null);
    if (precios.length) porClase[clave] = { n: precios.length, media: media3(precios) };
  }
  const resumen = {
    fechaActualizacion: new Date().toISOString(),
    n: conPrecio.length,
    media: media3(conPrecio.map((s) => s.precios.electrico)),
    barata: resumenDe(barata, barata.precios.electrico),
    cara: resumenDe(cara, cara.precios.electrico),
    porClase,
  };
  await writeFile("public/data/recarga-resumen.json", JSON.stringify(resumen));

  // Histórico: se añade la media de hoy al registro del día (sin tocar las de combustibles)
  const fecha = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid" }).format(new Date());
  let historico = { dias: [] };
  try {
    historico = JSON.parse(await readFile(HISTORICO, "utf8"));
  } catch { /* aún no existe */ }
  const dia = (historico.dias || []).find((d) => d.fecha === fecha) || { fecha, medias: {} };
  dia.medias.electrico = resumen.media;
  for (const [clave, d] of Object.entries(porClase)) dia.medias[`electrico_${clave}`] = d.media;
  historico.dias = (historico.dias || []).filter((d) => d.fecha !== fecha).concat(dia)
    .sort((a, b) => a.fecha.localeCompare(b.fecha));
  await writeFile(HISTORICO, JSON.stringify(historico));
  console.log(`OK: resumen y media de hoy en el histórico (${resumen.media} €/kWh)`);
}

// ---------- Ejecución ----------
try {
  console.log("Descargando tarifas...");
  await descargarTodo("/connectors/tariffs", procesarTarifas);
  console.log(`Conectores con precio de energía vigente: ${tarifas.size}`);

  console.log("Descargando ubicaciones...");
  await descargarTodo("/locations", procesarUbicaciones);

  if (estaciones.size < MIN_UBICACIONES) {
    throw new Error(`Solo ${estaciones.size} ubicaciones, no se guarda nada`);
  }

  const lista = [...estaciones.values()].sort((a, b) => a.id.localeCompare(b.id));
  const marcas = [...new Set(lista.map((s) => s.rotulo))].sort((a, b) => a.localeCompare(b));
  const conPrecio = lista.filter((s) => s.precios.electrico !== null).length;

  await mkdir("public/data", { recursive: true });
  await writeFile(
    SALIDA,
    JSON.stringify({
      fechaActualizacion: new Date().toISOString(),
      fuente: "Mapa Reve (MITECO y Red Eléctrica)",
      total: lista.length,
      conPrecio,
      marcas,
      estaciones: lista,
    })
  );
  console.log(`OK: ${lista.length} ubicaciones, ${conPrecio} con precio (${Math.round((conPrecio / lista.length) * 100)} %)`);

  await guardarResumenEHistorico(lista);
} catch (error) {
  console.log(`::error::No se pudo actualizar la recarga eléctrica: ${error.message}`);
  process.exit(1);
}
