const upstreamRoot = 'https://go-exvf.onrender.com';
const route = '/api/public/storefront/catalog';
const imageId = /^[\w.:-]{1,64}$/;

export async function fetchNexoss(path, env = process.env, request = fetch) {
  const token = env.NEXOSS_STOREFRONT_TOKEN;
  if (typeof token !== 'string' || token.length < 32) throw new Error('Catálogo no configurado');
  return request(new URL(path, upstreamRoot), {
    headers: { Authorization: `Bearer ${token}`, Accept: path === route ? 'application/json' : 'image/*' },
    signal: AbortSignal.timeout(20000),
    cache: 'no-store',
    redirect: 'error',
  });
}
function publicImage(value) {
  if (/^\/api\/public\/storefront\/image\/[\w.:-]{1,64}$/.test(value)) {
    return `/api/image?id=${encodeURIComponent(value.split('/').at(-1))}`;
  }
  try { return new URL(value).protocol === 'https:' ? value : ''; }
  catch { return ''; }
}
const text = (value, length = 100) => typeof value === 'string' ? value.trim().slice(0, length) : '';

export function cleanCatalog(payload, whatsapp = '') {
  if (payload?.success !== true || payload?.company !== 'MAKD SHOP' || !Array.isArray(payload.products)) {
    throw new Error('Respuesta de catálogo no autorizada');
  }
  const products = payload.products.flatMap(p => {
    const variants = Array.isArray(p?.variants) ? p.variants.flatMap(v => {
      const price = Number(v?.price), stock = Number(v?.stock);
      if (!v?.id || !Number.isFinite(price) || price <= 0 || !Number.isInteger(stock) || stock < 1) return [];
      return [{ id: String(v.id), size: text(v.size) || 'Única', color: text(v.color), stock, price }];
    }) : [];
    if (!p?.id || !text(p.name) || !variants.length) return [];
    return [{
      id: String(p.id), name: text(p.name, 200), brand: text(p.brand), model: text(p.model),
      category: text(p.category) || 'Otros', type: text(p.type), image: publicImage(text(p.image, 2048)), variants,
    }];
  });
  return { success: true, company: 'MAKD SHOP', currency: 'USD', updatedAt: payload.updatedAt || null,
    whatsapp: /^58\d{10}$/.test(whatsapp) ? whatsapp : '', products };
}

export async function loadPublicCatalog(env = process.env, request = fetch) {
  const res = await fetchNexoss(route, env, request);
  if (!res.ok) throw new Error('NEXOSS no devolvió un catálogo válido');
  return cleanCatalog(await res.json(), env.MAKD_PUBLIC_WHATSAPP);
}
export async function loadPublicImage(id, env = process.env, request = fetch) {
  if (!imageId.test(String(id || ''))) return null;
  const res = await fetchNexoss(`/api/public/storefront/image/${encodeURIComponent(id)}`, env, request);
  if (!res.ok) return null;
  const type = res.headers.get('content-type') || '';
  if (!/^image\/(?:jpeg|png|webp)$/.test(type)) return null;
  const body = Buffer.from(await res.arrayBuffer());
  return body.length && body.length <= 3 * 1024 * 1024 ? { type, body } : null;
}

// Compatibility with the existing Vercel project layout.
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store, max-age=0');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  if (req.method !== 'GET') {
    res.setHeader('Allow','GET'); return res.status(405).json({ success:false, error:'Método no permitido' });
  }
  try { return res.status(200).json(await loadPublicCatalog()); }
  catch { return res.status(503).json({ success:false, error:'Catálogo temporalmente no disponible' }); }
}
