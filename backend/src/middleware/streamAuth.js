import { verifyToken } from '../services/authService.js';
import db from '../config/database.js';

/**
 * Middleware to verify a short-lived stream token (for video streaming).
 * HTML5 video elements can't send Authorization headers, so the token travels in the
 * `streamToken` query parameter. Only tokens minted by POST /api/videos/:libraryId/stream-token
 * are accepted here: they expire quickly and are bound to one library and one key.
 * Regular 24h login tokens are rejected, so they never end up in URLs or proxy logs.
 */
export function authenticateStreamToken(req, res, next) {
  const token = req.query.streamToken || req.headers['authorization']?.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Stream token required' });
  }

  try {
    const decoded = verifyToken(token);

    if (decoded.tokenType !== 'stream') {
      return res.status(403).json({ error: 'Invalid stream token' });
    }

    const user = db.prepare('SELECT id, is_active FROM users WHERE id = ?').get(decoded.userId);
    if (!user) {
      return res.status(403).json({ error: 'Invalid or expired token' });
    }
    if (user.is_active !== 1) {
      return res.status(403).json({ error: 'Account is inactive' });
    }

    req.user = decoded; // Attach token info to request
    next();
  } catch (error) {
    return res.status(403).json({ error: 'Invalid or expired token' });
  }
}
