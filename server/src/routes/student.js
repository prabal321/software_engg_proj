import express from 'express';
import authMiddleware from '../middleware/auth.js';
import { requireRole } from '../middleware/roles.js';
import { supabase } from '../supabaseClient.js';

const router = express.Router();

/**
 * GET /student/profile
 * Returns cgpa and credits_acc from students table
 */
router.get(
  '/profile',
  authMiddleware,
  requireRole('student'),
  async (req, res) => {
    try {
      const userId = req.user.id;

      const { data, error } = await supabase
        .from('students')
        .select('cgpa, credits_acc')
        .eq('user_id', userId)
        .single();

      if (error) {
        return res.status(500).json({ error: error.message });
      }

      return res.json(data);
    } catch (err) {
      return res.status(500).json({ error: 'Failed to fetch student profile' });
    }
  }
);

export default router;
