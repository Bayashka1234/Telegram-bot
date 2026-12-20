import { timingSafeEqual } from 'node:crypto';

// The private treatment is server-only configuration, NOT a public repository asset.
// Use a distinct, high-entropy director token; never reuse the chat or provider key.
export default function directorHandler(req, res) {
  res.setHeader('Cache-Control', 'private, no-store, max-age=0');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow, noarchive');
  res.setHeader('Referrer-Policy', 'no-referrer');

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Use POST.' });
  }
  // No CORS permission is granted. Reject cross-site browser requests before auth.
  if (req.headers['sec-fetch-site'] === 'cross-site') {
    return res.status(403).json({ error: 'Cross-site request rejected.' });
  }
  const token = process.env.DIRECTOR_ACCESS_TOKEN;
  const treatment = process.env.DIRECTOR_TREATMENT_TEXT;
  if (!token || token.length < 32 || token.length > 256 || !treatment?.trim()) {
    return res.status(503).json({ error: 'The director’s room is not configured yet.' });
  }
  const authorization = req.headers.authorization;
  if (typeof authorization !== 'string' || authorization.length > 263) {
    return res.status(401).json({ error: 'Access denied.' });
  }
  const supplied = Buffer.from(authorization, 'utf8');
  const expected = Buffer.from(`Bearer ${token}`, 'utf8');
  if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) {
    return res.status(401).json({ error: 'Access denied.' });
  }
  return res.status(200).json({ treatment });
}
