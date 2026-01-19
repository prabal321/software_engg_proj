import express from 'express';
import { supabase } from '../supabaseClient.js';

const router = express.Router();

/**
 * POST /auth/signup
 * Body: { email, password, role }
 */
router.post('/signup', async (req, res) => {
  const { email, password, role } = req.body;

  if (!email || !password || !role) {
    return res.status(400).json({ error: 'Missing fields' });
  }

  try {
    // 1. Create auth user
    const { data: authData, error: authError } =
      await supabase.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
      });

    if (authError) {
      return res.status(400).json({ error: authError.message });
    }

    const userId = authData.user.id;

    // 2. Create profile with role
    const { error: profileError } = await supabase
      .from('profiles')
      .insert({
        id: userId,
        role,
      });

    if (profileError) {
      return res.status(400).json({ error: profileError.message });
    }

    res.json({ message: 'Signup successful' });
  } catch (err) {
    res.status(500).json({ error: 'Signup failed' });
  }
});

/**
 * POST /auth/login
 * Body: { email, password }
 * Response: { access_token, role }
 */
router.post('/login', async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Missing credentials' });
  }

  try {
    // 1. Login user
    const { data, error } =
      await supabase.auth.signInWithPassword({
        email,
        password,
      });

    if (error) {
      return res.status(401).json({ error: error.message });
    }

    const accessToken = data.session.access_token;
    const userId = data.user.id;

    // 2. Get role from profiles
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', userId)
      .single();

    if (profileError) {
      return res.status(400).json({ error: 'Profile not found' });
    }

    res.json({
      access_token: accessToken,
      role: profile.role,
    });
  } catch (err) {
    res.status(500).json({ error: 'Login failed' });
  }
});

export default router;
