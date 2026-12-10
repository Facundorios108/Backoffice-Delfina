import { isChristmasIconActive } from './_pwaConfig.js';
import {
  CHRISTMAS_APPLE_ICON_BASE64,
  DEFAULT_APPLE_ICON_BASE64
} from './_appleTouchIcons.js';

export default function handler(req, res) {
  const base64 = isChristmasIconActive()
    ? CHRISTMAS_APPLE_ICON_BASE64
    : DEFAULT_APPLE_ICON_BASE64;
  const buffer = Buffer.from(base64, 'base64');

  res.statusCode = 200;
  res.setHeader('Content-Type', 'image/png');
  res.setHeader('Content-Length', String(buffer.length));
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
  res.setHeader('CDN-Cache-Control', 'no-store');
  res.setHeader('Vercel-CDN-Cache-Control', 'no-store');

  if (req.method === 'HEAD') {
    res.end();
    return;
  }

  res.end(buffer);
}
