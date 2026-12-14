import { loadPublicImage } from './catalog.js';
export default async function handler(req, res) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'private, max-age=300');
  if (req.method !== 'GET') return res.status(405).end();
  try {
    const image = await loadPublicImage(req.query.id);
    if (!image) return res.status(404).end();
    res.setHeader('Content-Type', image.type);
    return res.status(200).send(image.body);
  } catch { return res.status(404).end(); }
}
