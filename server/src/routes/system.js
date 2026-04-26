import express from 'express';
import authMiddleware from '../middleware/auth.js';
import { supabase } from '../supabaseClient.js';

const router = express.Router();

/**
 * GET /system/current-semester
 */
router.get('/current-semester', authMiddleware, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('system_settings')
      .select('value')
      .eq('key', 'current_semester')
      .single();

    if (error || !data) {
      return res
        .status(500)
        .json({ error: 'Current semester not configured' });
    }

    res.json({ semester: data.value });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch current semester' });
  }
});

export default router;
