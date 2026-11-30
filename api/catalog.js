/**
 * Vercel serverless proxy: keeps the NEXOSS bearer token off the browser.
 * Configure NEXOSS_STOREFRONT_TOKEN in Vercel project environment variables.
 */
const DEFAULT_CATALOG_URL = "https://go-exvf.onrender.com/api/public/storefront/catalog";

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store, max-age=0");
  res.setHeader("X-Content-Type-Options", "nosniff");

  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ success: false, error: "Método no permitido" });
  }

  const token = process.env.NEXOSS_STOREFRONT_TOKEN;
  const endpoint = process.env.NEXOSS_CATALOG_URL || DEFAULT_CATALOG_URL;
  if (!token) {
    return res.status(503).json({ success: false, error: "Catálogo pendiente de configuración" });
  }

  let url;
  try {
    url = new URL(endpoint);
    if (url.protocol !== "https:" || url.hostname !== "go-exvf.onrender.com") {
      return res.status(503).json({ success: false, error: "URL de catálogo no permitida" });
    }
  } catch {
    return res.status(503).json({ success: false, error: "Configuración de catálogo inválida" });
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);
    let upstream;
    try {
      upstream = await fetch(url.toString(), {
        method: "GET",
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${token}`
        },
        cache: "no-store",
        redirect: "error",
        signal: controller.signal
      });
    } finally {
      clearTimeout(timer);
    }

    if (!upstream.ok) {
      return res.status(502).json({ success: false, error: "NEXOSS no devolvió un catálogo válido" });
    }

    const payload = await upstream.json();
    if (payload?.success !== true || payload?.company !== "MAKD SHOP" || !Array.isArray(payload.products)) {
      return res.status(502).json({ success: false, error: "Catálogo no autorizado o respuesta inválida" });
    }

    const products = payload.products
      .filter(p => p && p.id != null && typeof p.name === "string" &&
        Number.isFinite(Number(p.price)) && Number(p.price) >= 0 &&
        Number.isFinite(Number(p.stock)) && Number(p.stock) > 0)
      .map(p => ({
        id: String(p.id),
        name: p.name,
        category: typeof p.category === "string" ? p.category : "Accesorios",
        price: Number(p.price),
        image: typeof p.image === "string" && /^https:\/\//.test(p.image) ? p.image : "",
        stock: Number(p.stock),
        variants: Array.isArray(p.variants) ? p.variants : [],
        tag: typeof p.tag === "string" ? p.tag : "Disponible"
      }));

    return res.status(200).json({ success: true, company: "MAKD SHOP", products });
  } catch {
    return res.status(502).json({ success: false, error: "No fue posible consultar NEXOSS" });
  }
}
