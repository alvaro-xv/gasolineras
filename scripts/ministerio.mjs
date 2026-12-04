// Descarga y normaliza las gasolineras del Ministerio (compartido por los scripts)

const URL_MINETUR =
  "https://sedeaplicaciones.minetur.gob.es/ServiciosRESTCarburantes/PreciosCarburantes/EstacionesTerrestres/";

const REINTENTOS = 5;                 // intentos totales
const ESPERA_BASE_MS = 15000;         // 15 s, 30 s, 60 s, 120 s entre intentos
const ESTADOS_REINTENTABLES = new Set([429, 500, 502, 503, 504]);

function parsePrice(val) {
  if (!val) return null;
  const num = parseFloat(String(val).replace(",", "."));
  return Number.isNaN(num) ? null : num;
}

const dormir = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function descargarJson() {
  let ultimoError;
  for (let intento = 1; intento <= REINTENTOS; intento++) {
    try {
      const response = await fetch(URL_MINETUR, {
        signal: AbortSignal.timeout(120000),
        headers: {
          Accept: "application/json",
          "User-Agent": "Mozilla/5.0 (compatible; mapfuel-actualizador/1.0)",
        },
      });
      if (response.ok) return await response.json();

      ultimoError = new Error(`El Ministerio respondió ${response.status}`);
      // Errores no reintentables (400, 403, 404...): no tiene sentido insistir
      if (!ESTADOS_REINTENTABLES.has(response.status)) throw ultimoError;
    } catch (error) {
      ultimoError = error;
      if (error.noReintentar) throw error;
    }

    if (intento < REINTENTOS) {
      const espera = ESPERA_BASE_MS * 2 ** (intento - 1);
      console.warn(
        `Intento ${intento}/${REINTENTOS} fallido (${ultimoError.message}). Reintentando en ${espera / 1000} s...`
      );
      await dormir(espera);
    }
  }
  throw new Error(`${ultimoError.message} (tras ${REINTENTOS} intentos)`);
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
