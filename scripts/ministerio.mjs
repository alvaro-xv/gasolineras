// Descarga y normaliza las gasolineras del Ministerio (compartido por los scripts)

// Se prueban en orden: primero el intermediario de Cloudflare y luego el Ministerio directo.
const URLS_MINISTERIO = [
  // Intermediario en Cloudflare (functions/api/ministerio.js): GitHub no llega al Ministerio
  "https://mapfuel.pages.dev/api/ministerio?ruta=EstacionesTerrestres/",
  "https://energia.serviciosmin.gob.es/ServiciosRestCarburantes/PreciosCarburantes/EstacionesTerrestres/",
  "https://sedeaplicaciones.minetur.gob.es/ServiciosRESTCarburantes/PreciosCarburantes/EstacionesTerrestres/",
];

const RONDAS = 3;              // veces que se recorre la lista completa de URLs
const ESPERA_BASE_MS = 20000;  // 20 s, 40 s entre rondas

function parsePrice(val) {
  if (!val) return null;
  const num = parseFloat(String(val).replace(",", "."));
  return Number.isNaN(num) ? null : num;
}

const dormir = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function descargarDe(url) {
  const response = await fetch(url, {
    signal: AbortSignal.timeout(120000),
    headers: {
      Accept: "application/json",
      "User-Agent": "Mozilla/5.0 (compatible; mapfuel-actualizador/1.0)",
    },
  });
  if (!response.ok) throw new Error(`respondió ${response.status}`);

  const raw = await response.json();
  if (!raw || !Array.isArray(raw.ListaEESSPrecio)) {
    const claves = raw && typeof raw === "object" ? Object.keys(raw).join(", ") : typeof raw;
    throw new Error(`formato inesperado (claves recibidas: ${claves})`);
  }
  return raw;
}

async function descargarJson() {
  const errores = [];
  for (let ronda = 1; ronda <= RONDAS; ronda++) {
    for (const url of URLS_MINISTERIO) {
      const host = new URL(url).host;
      try {
        const raw = await descargarDe(url);
        console.log(`Datos descargados de ${host} (ronda ${ronda})`);
        return raw;
      } catch (error) {
        const detalle = error.cause?.code || error.cause?.message || "";
        const texto = detalle ? `${error.message} (${detalle})` : error.message;
        errores.push(`${host}: ${texto}`);
        console.warn(`Ronda ${ronda}/${RONDAS} - ${host}: ${texto}`);
      }
    }
    if (ronda < RONDAS) {
      const espera = ESPERA_BASE_MS * ronda;
      console.warn(`Reintentando en ${espera / 1000} s...`);
      await dormir(espera);
    }
  }
  throw new Error(`Ninguna URL del Ministerio ha funcionado. Últimos errores: ${errores.slice(-2).join(" | ")}`);
}

export async function descargarEstaciones() {
  const raw = await descargarJson();

  const estaciones = raw.ListaEESSPrecio.map((station) => ({
    id: station["IDEESS"],
    rotulo: station["Rótulo"]?.trim() || "OTRA",
    direccion: station["Dirección"]?.trim() || "",
    municipio: station["Municipio"]?.trim() || "",
    provincia: station["Provincia"]?.trim() || "",
    horario: station["Horario"]?.trim() || "No especificado",
    lat: parsePrice(station["Latitud"]),
    lon: parsePrice(station["Longitud (WGS84)"]),
    precios: {
      gasolina95: parsePrice(station["Precio Gasolina 95 E5"]),
      gasolina98: parsePrice(station["Precio Gasolina 98 E5"]),
      gasoleoA: parsePrice(station["Precio Gasoleo A"]),
      gasoleoPremium: parsePrice(station["Precio Gasoleo Premium"]),
      glp: parsePrice(station["Precio Gases licuados del petróleo"]),
      gnc: parsePrice(station["Precio Gas natural comprimido"]),
    },
  })).filter((s) => s.lat !== null && s.lon !== null);

  // Si el Ministerio devuelve muy pocos datos, mejor no tocar nada
  if (estaciones.length < 1000) {
    throw new Error(`Datos insuficientes (${estaciones.length}), no se guarda nada`);
  }
  return estaciones;
}
