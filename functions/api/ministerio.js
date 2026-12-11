// Intermediario hacia el Ministerio: las IP de GitHub (Azure) no consiguen conectar con
// energia.serviciosmin.gob.es, pero Cloudflare quizá sí. La GitHub Action pide los datos aquí.
// Solo deja pasar unas pocas rutas fijas: no es un proxy abierto.
const BASE = "https://energia.serviciosmin.gob.es/ServiciosRestCarburantes/PreciosCarburantes/";
const RUTAS_VALIDAS = /^(EstacionesTerrestres\/|EstacionesTerrestresHist\/\d{2}-\d{2}-\d{4}|EstacionesTerrestresHist\/\d{4}-\d{2}-\d{2}|Listados\/Provincias\/)$/;

export async function onRequestGet({ request }) {
  const ruta = new URL(request.url).searchParams.get("ruta") || "EstacionesTerrestres/";
  if (!RUTAS_VALIDAS.test(ruta)) {
    return new Response("Ruta no permitida", { status: 400 });
  }
  try {
    const respuesta = await fetch(BASE + ruta, {
      headers: { Accept: "application/json", "User-Agent": "Mozilla/5.0 (compatible; mapfuel/1.0)" },
      signal: AbortSignal.timeout(50000),
    });
    return new Response(respuesta.body, {
      status: respuesta.status,
      headers: {
        "Content-Type": respuesta.headers.get("Content-Type") || "application/json",
        "Cache-Control": "no-store",
        "X-Origen": "ministerio-via-cloudflare",
      },
    });
  } catch (error) {
    return new Response(`No se pudo conectar con el Ministerio: ${error.message}`, { status: 502 });
  }
}
