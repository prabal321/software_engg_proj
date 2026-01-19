import { supabase } from '../supabaseClient.js';

export default async function authMiddleware(req, res, next) {
  try {
    if (req.method === 'OPTIONS') {
      return res.sendStatus(204);
    }

    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Missing Authorization header' });
    }

    const token = authHeader.split(' ')[1];

    // ✅ Supabase verifies the JWT internally
    const { data, error } = await supabase.auth.getUser(token);

    if (error || !data?.user) {
      return res.status(401).json({ error: 'Invalid or expired token' });
    }

    req.user = {
      id: data.user.id,
      email: data.user.email,
    };

    next();
  } catch (err) {
    return res.status(500).json({ error: 'Auth middleware failed' });
  }
}
