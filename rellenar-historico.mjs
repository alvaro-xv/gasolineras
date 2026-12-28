// Rellena en historico.json los días que faltan, usando el histórico de la API del Ministerio.
// Uso: node scripts/rellenar-historico.mjs [días hacia atrás, por defecto 14]
// No sobrescribe días que ya existen.
import { readFile, writeFile } from "node:fs/promises";

const HISTORICO = "public/data/historico.json";
// Primero el intermediario de Cloudflare (GitHub no llega al Ministerio) y luego el Ministerio directo
const ORIGENES = [
  (f) => "https://mapfuel.pages.dev/api/ministerio?ruta=EstacionesTerrestresHist/" + f,
  (f) => "https://energia.serviciosmin.gob.es/ServiciosRestCarburantes/PreciosCarburantes/EstacionesTerrestresHist/" + f,
];
const DIAS_ATRAS = Number(process.argv[2] || 14);

const CAMPOS = {
  gasolina95: "Precio Gasolina 95 E5",
  gasolina98: "Precio Gasolina 98 E5",
  gasoleoA: "Precio Gasoleo A",
  gasoleoPremium: "Precio Gasoleo Premium",
  glp: "Precio Gases licuados del petróleo",
  gnc: "Precio Gas natural comprimido",
};

const dormir = (ms) => new Promise((r) => setTimeout(r, ms));

// Acepta el nombre con espacios o con la forma escapada _x0020_
function campo(estacion, nombre) {
  return estacion[nombre] ?? estacion[nombre.replaceAll(" ", "_x0020_")];
}

function parsePrice(val) {
  if (!val) return null;
  const num = parseFloat(String(val).replace(",", "."));
  return Number.isNaN(num) ? null : num;
}

function fechaMadrid(date) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid" }).format(date); // AAAA-MM-DD
}

const formatos = [
  (f) => f.split("-").reverse().join("-"), // dd-mm-aaaa
  (f) => f,                                // aaaa-mm-dd
];

async function descargarDia(fecha) {
  for (const formato of formatos) for (const origen of ORIGENES) {
    const url = origen(formato(fecha));
    try {
      const res = await fetch(url, {
        signal: AbortSignal.timeout(180000),
        headers: { Accept: "application/json", "User-Agent": "mapfuel-actualizador/1.0" },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const raw = await res.json();
      if (!Array.isArray(raw.ListaEESSPrecio)) throw new Error("formato inesperado");
      console.log(`  ${fecha}: ${raw.ListaEESSPrecio.length} estaciones (Fecha API: ${raw.Fecha}, URL: ${url})`);
      return raw.ListaEESSPrecio;
    } catch (err) {
      console.warn(`  ${fecha}: ${url} falló (${err.message})`);
    }
  }
  return null;
}

function calcularMedias(estaciones) {
  const medias = {};
  for (const [clave, nombre] of Object.entries(CAMPOS)) {
    const precios = estaciones
      .filter((s) => parsePrice(campo(s, "Latitud")) !== null && parsePrice(campo(s, "Longitud (WGS84)")) !== null)
      .map((s) => parsePrice(campo(s, nombre)))
      .filter((p) => p !== null && p > 0);
    if (precios.length) {
      medias[clave] = Math.round((precios.reduce((a, b) => a + b, 0) / precios.length) * 1000) / 1000;
    }
  }
  return medias;
}

let historico = { dias: [] };
try {
  historico = JSON.parse(await readFile(HISTORICO, "utf8"));
} catch {
  // Aún no existe
}
// Un día solo con datos eléctricos (lo guarda el script de recarga) sigue contando como "falta"
const tieneGasolina = (d) => Object.keys(d.medias || {}).some((k) => !k.startsWith("electrico"));
const existentes = new Set((historico.dias || []).filter(tieneGasolina).map((d) => d.fecha));

let anadidos = 0;
for (let i = DIAS_ATRAS; i >= 1; i--) {
  const fecha = fechaMadrid(new Date(Date.now() - i * 86400000));
  if (existentes.has(fecha)) continue;

  console.log(`Falta ${fecha}, descargando...`);
  const estaciones = await descargarDia(fecha);
  if (!estaciones || estaciones.length < 1000) {
    console.warn(`  ${fecha}: sin datos suficientes, se omite`);
    continue;
  }
  const medias = calcularMedias(estaciones);
  if (!Object.keys(medias).length) {
    console.warn(`  ${fecha}: no se pudo calcular ninguna media, se omite`);
    continue;
  }
  const previo = historico.dias.find((d) => d.fecha === fecha);
  for (const [k, v] of Object.entries(previo?.medias || {})) if (k.startsWith("electrico")) medias[k] = v;
  historico.dias = historico.dias.filter((d) => d.fecha !== fecha);
  historico.dias.push({ fecha, medias });
  anadidos++;
  await dormir(2000);
}

historico.dias.sort((a, b) => a.fecha.localeCompare(b.fecha));
await writeFile(HISTORICO, JSON.stringify(historico));
console.log(`OK: ${anadidos} días añadidos, histórico con ${historico.dias.length} días`);
