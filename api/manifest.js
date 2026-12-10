import { getManifestData } from './_pwaConfig.js';

export default function handler(req, res) {
  const manifest = getManifestData();

  res.statusCode = 200;
  res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
  res.setHeader('CDN-Cache-Control', 'no-store');
  res.setHeader('Vercel-CDN-Cache-Control', 'no-store');

  if (req.method === 'HEAD') {
    res.end();
    return;
  }

  res.end(JSON.stringify(manifest, null, 2));
}
