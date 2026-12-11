// Prueba la API pública de Mapa Reve y guarda un informe con el formato real de las respuestas.
// La clave se lee de la variable de entorno REVE_API_KEY y nunca se escribe en el informe.
import { writeFile, mkdir } from "node:fs/promises";

const BASE = "https://www.mapareve.es/api/external/v1";
const KEY = process.env.REVE_API_KEY;
if (!KEY) {
  console.error("Falta la variable REVE_API_KEY");
  process.exit(1);
}

const SALIDA = "informes/reve-muestra.md";
const lineas = [];
const log = (t = "") => { lineas.push(t); console.log(t); };
const recorta = (t, n) => (t.length > n ? t.slice(0, n) + "\n…(recortado)" : t);
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));

// Pocas consultas y con pocos elementos: la API permite 5 veces por hora cada consulta
const PRUEBAS = [
  { nombre: "Operadores (CPOs)", ruta: "/cpos?limit=2" },
  { nombre: "Ubicaciones, page=0", ruta: "/locations?limit=2&page=0" },
  { nombre: "Ubicaciones, page=1", ruta: "/locations?limit=2&page=1" },
  { nombre: "Tarifas de conectores, page=0", ruta: "/connectors/tariffs?limit=2&page=0" },
  { nombre: "Tarifas de conectores, page=1", ruta: "/connectors/tariffs?limit=2&page=1" },
  { nombre: "Estado operativo, page=1", ruta: "/evses/operational_status?limit=2&page=1" },
];

log("# Informe de la API pública de Mapa Reve");
log("");
log(`Fecha: ${new Date().toISOString()}`);

for (const p of PRUEBAS) {
  log(`\n## ${p.nombre}\n`);
  log(`- Ruta: \`${p.ruta}\``);
  try {
    const t0 = Date.now();
    const res = await fetch(BASE + p.ruta, {
      headers: { "x-api-key": KEY, Accept: "application/json", "User-Agent": "mapfuel (github.com/alvaro-xv/gasolineras)" },
      signal: AbortSignal.timeout(120000),
    });
    const texto = await res.text();
    log(`- Respuesta: HTTP ${res.status} · ${res.headers.get("content-type")} · ${(texto.length / 1024).toFixed(1)} KB · ${Date.now() - t0} ms`);

    const cabeceras = [...res.headers.entries()].filter(([k]) => /rate|limit|retry|total|page|count|link/i.test(k));
    if (cabeceras.length) log("- Cabeceras de interés: " + cabeceras.map(([k, v]) => `\`${k}: ${v}\``).join(", "));

    try {
      const json = JSON.parse(texto);
      const raiz = Array.isArray(json) ? `array de ${json.length}` : `objeto con claves: ${Object.keys(json).join(", ")}`;
      log(`- Estructura: ${raiz}`);
      log("\n```json\n" + recorta(JSON.stringify(json, null, 2), 7000) + "\n```");
    } catch {
      log("\n```\n" + recorta(texto, 1500) + "\n```");
    }
  } catch (error) {
    log(`- ERROR: ${error.message}${error.cause?.code ? " (" + error.cause.code + ")" : ""}`);
  }
  await dormir(1500);
}

await mkdir("informes", { recursive: true });
await writeFile(SALIDA, lineas.join("\n") + "\n");
console.log(`\nInforme guardado en ${SALIDA}`);
