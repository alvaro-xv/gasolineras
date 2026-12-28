// Cruza las gasolineras del Ministerio con los puntos de recarga del Mapa Reve.
// Una gasolinera "tiene recarga" si hay un punto de recarga en su recinto: se decide por distancia
// y, a partir de cierta distancia, también por la marca o por la calle y el número.
// Genera public/data/cruce.json:
//   g2e: { idGasolinera: [ resumen de cada punto de recarga asociado ] }
//   e2g: { idPuntoRecarga: idGasolinera }
// Uso: node scripts/cruzar.mjs            (con --informe imprime ejemplos para revisar)
import { readFile, writeFile } from "node:fs/promises";

const GASOLINERAS = "public/data/estaciones.json";
const RECARGA = "public/data/recarga.json";
const SALIDA = "public/data/cruce.json";

const DIST_SEGURA = 40;   // m: dentro del recinto, se asocia sin más comprobaciones
const DIST_MAX = 150;     // m: más lejos nunca se asocia
const INFORME = process.argv.includes("--informe");

const leer = async (ruta) => JSON.parse(await readFile(ruta, "utf8"));

function distM(lat1, lon1, lat2, lon2) {
  const rad = Math.PI / 180;
  const x = (lon2 - lon1) * rad * Math.cos(((lat1 + lat2) / 2) * rad);
  const y = (lat2 - lat1) * rad;
  return 6371000 * Math.hypot(x, y);
}

const sinAcentos = (t) => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase();

// Marcas que son la misma empresa aunque el nombre cambie entre el Ministerio y el Mapa Reve
const FAMILIAS = [
  ["REPSOL", ["REPSOL"]],
  ["MOEVE", ["MOEVE", "CEPSA", "CAMPSA"]],
  ["PLENOIL", ["PLENOIL", "PLENERGY"]],
  ["GALP", ["GALP"]],
  ["BP", ["BP"]],
  ["SHELL", ["SHELL"]],
  ["BALLENOIL", ["BALLENOIL"]],
  ["CARREFOUR", ["CARREFOUR"]],
  ["EROSKI", ["EROSKI"]],
  ["ALCAMPO", ["ALCAMPO"]],
  ["LECLERC", ["LECLERC"]],
  ["PETRONOR", ["PETRONOR"]],
  ["Q8", ["Q8"]],
  ["AVIA", ["AVIA"]],
  ["TAMOIL", ["TAMOIL"]],
  ["DISA", ["DISA"]],
  ["NATURGY", ["NATURGY"]],
  ["TOTALENERGIES", ["TOTALENERGIES", "TOTAL"]],
  ["IBERDROLA", ["IBERDROLA"]],
  ["ENDESA", ["ENDESA"]],
  ["TESLA", ["TESLA"]],
];

function familia(nombre) {
  const t = sinAcentos(nombre);
  for (const [fam, claves] of FAMILIAS) {
    if (claves.some((k) => new RegExp(`(^|[^A-Z0-9])${k}([^A-Z0-9]|$)`).test(t))) return fam;
  }
  return null;
}

const PALABRAS_VIAS = new Set(["AV", "AVDA", "AVENIDA", "C", "CL", "CALLE", "CR", "CTRA", "CARRETERA", "PS", "PASEO", "PL", "PLAZA",
  "DE", "DEL", "LA", "LAS", "LOS", "EL", "Y", "KM", "SN", "S", "N", "POL", "IND", "POLIGONO", "CAMINO", "CM", "RONDA", "TRAVESIA"]);

// "AVENIDA INDUSTRIA (DE LA), 52" y "AV. DE LA INDUSTRIA 52" -> { palabras: {INDUSTRIA}, numero: 52 }
function direccionClave(dir) {
  const t = sinAcentos(dir).replace(/[().,\/-]/g, " ");
  const partes = t.split(/\s+/).filter(Boolean);
  const numeros = partes.filter((p) => /^\d{1,4}$/.test(p));
  const palabras = new Set(partes.filter((p) => !PALABRAS_VIAS.has(p) && !/^\d+$/.test(p) && p.length > 2));
  const km = /\bKM\.?\s*\d/.test(t);
  return { palabras, numero: km ? null : numeros.length ? numeros[numeros.length - 1] : null };
}

function compartePalabra(a, b) {
  for (const p of a.palabras) if (b.palabras.has(p)) return true;
  return false;
}

function mismaDireccion(a, b) {
  return Boolean(a.numero && b.numero && a.numero === b.numero && compartePalabra(a, b));
}

// Misma calle y portales contiguos (22 y 24): suele ser el mismo recinto
function calleCercana(a, b) {
  if (!a.numero || !b.numero || !compartePalabra(a, b)) return false;
  return Math.abs(Number(a.numero) - Number(b.numero)) <= 4;
}

// ¿El punto de recarga es de la misma marca que la gasolinera? Mira la familia de marcas
// (Repsol = Repsol Soluciones Energéticas) o si el nombre de la gasolinera aparece en el texto del punto.
const GENERICAS = new Set(["ESTACION", "GASOLINERA", "E.S.", "ES", "AREA", "SERVICIO", "SERVICIOS", "GRUPO", "CENTRO"]);
function mismaMarca(g, p, textoPunto) {
  const famP = familia(p.rotulo) || familia(p.nombre) || familia(p.direccion);
  if (famP && g._fam && famP === g._fam) return true;
  const primera = sinAcentos(g.rotulo).split(/[\s-]+/)[0];
  if (primera.length < 4 || GENERICAS.has(primera)) return false;
  return new RegExp(`(^|[^A-Z0-9])${primera.replace(/[^A-Z0-9]/g, "")}([^A-Z0-9]|$)`).test(textoPunto);
}

export function cruzar(gasolineras, puntos) {
  // Rejilla de ~1,1 km para buscar vecinos sin comparar todo con todo
  const celda = (lat, lon) => `${Math.floor(lat * 100)}|${Math.floor(lon * 100)}`;
  const rejilla = new Map();
  for (const g of gasolineras) {
    g._fam = familia(g.rotulo);
    g._dir = direccionClave(g.direccion);
    const k = celda(g.lat, g.lon);
    if (!rejilla.has(k)) rejilla.set(k, []);
    rejilla.get(k).push(g);
  }

  const enlaces = []; // { punto, gas, d, motivo }
  const dudosos = []; // descartados entre DIST_SEGURA y DIST_MAX (para revisar)
  for (const p of puntos) {
    const textoPunto = sinAcentos(`${p.rotulo} ${p.nombre} ${p.direccion}`);
    const dirP = direccionClave(p.direccion);
    let mejor = null;
    const f0 = Math.floor(p.lat * 100), l0 = Math.floor(p.lon * 100);
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
      for (const g of rejilla.get(`${f0 + dx}|${l0 + dy}`) || []) {
        const d = distM(p.lat, p.lon, g.lat, g.lon);
        if (d > DIST_MAX) continue;
        const marca = mismaMarca(g, p, textoPunto);
        const direccion = mismaDireccion(dirP, g._dir);
        let motivo = null;
        if (d <= DIST_SEGURA) motivo = "distancia";
        else if (direccion) motivo = "dirección";
        else if (marca) motivo = "marca";
        else if (d <= 80 && calleCercana(dirP, g._dir)) motivo = "calle";
        if (!motivo) {
          dudosos.push({ p, g, d });
          continue;
        }
        // Puntuación: cuanto menor, mejor. La coincidencia de dirección o marca pesa más que unos metros.
        const score = d - (direccion ? 60 : 0) - (marca ? 40 : 0);
        if (!mejor || score < mejor.score) mejor = { gas: g, d, motivo, score };
      }
    }
    if (mejor) enlaces.push({ punto: p, ...mejor });
  }
  return { enlaces, dudosos };
}

function resumenPunto(p) {
  return {
    id: p.id,
    rotulo: p.rotulo,
    puntos: p.puntos,
    potenciaMax: p.potenciaMax,
    precio: p.precios.electrico,
    conectores: p.conectores,
  };
}

async function main() {
  const gas = (await leer(GASOLINERAS)).estaciones;
  const reve = await leer(RECARGA);
  const { enlaces, dudosos } = cruzar(gas, reve.estaciones);

  const g2e = {};
  const e2g = {};
  for (const { punto, gas: g } of enlaces) {
    (g2e[g.id] ||= []).push(resumenPunto(punto));
    e2g[punto.id] = g.id;
  }
  for (const lista of Object.values(g2e)) lista.sort((a, b) => b.potenciaMax - a.potenciaMax);

  const porMotivo = {};
  enlaces.forEach((e) => { porMotivo[e.motivo] = (porMotivo[e.motivo] || 0) + 1; });
  console.log(`Puntos de recarga asociados: ${enlaces.length} de ${reve.estaciones.length}`);
  console.log(`Gasolineras con recarga: ${Object.keys(g2e).length} de ${gas.length}`, porMotivo);

  if (INFORME) {
    const muestra = (arr, n) => arr.filter((_, i) => i % Math.max(1, Math.floor(arr.length / n)) === 0).slice(0, n);
    const linea = (p, g, d, extra = "") =>
      `${Math.round(d)} m · ${g.rotulo} «${g.direccion}, ${g.municipio}» ↔ ${p.rotulo} «${p.direccion}, ${p.municipio}» ${extra}`;
    console.log("\n--- Asociados por dirección o marca (más lejos de 40 m) ---");
    muestra(enlaces.filter((e) => e.motivo !== "distancia"), 25).forEach((e) => console.log(linea(e.punto, e.gas, e.d, `[${e.motivo}]`)));
    console.log("\n--- Descartados entre 40 y 150 m ---");
    const yaAsociados = new Set(enlaces.map((e) => e.punto.id));
    muestra(dudosos.filter((x) => !yaAsociados.has(x.p.id)), 25).forEach((x) => console.log(linea(x.p, x.g, x.d)));
    return;
  }

  await writeFile(
    SALIDA,
    JSON.stringify({
      fechaActualizacion: new Date().toISOString(),
      fechaRecarga: reve.fechaActualizacion,
      total: enlaces.length,
      g2e,
      e2g,
    })
  );
  console.log(`OK: ${SALIDA} guardado`);
}

// Solo se ejecuta al lanzarlo directamente (no al importarlo)
if (import.meta.url === `file://${process.argv[1]}`) await main();
