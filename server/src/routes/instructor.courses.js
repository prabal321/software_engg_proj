import express from 'express';
import authMiddleware from '../middleware/auth.js';
import { requireRole } from '../middleware/roles.js';
import { supabase } from '../supabaseClient.js';

const router = express.Router();

/**
 * POST /instructor/courses
 * Instructor creates a new course (goes to FA for approval)
 */
router.post(
  '/',
  authMiddleware,
  requireRole('instructor'),
  async (req, res) => {
    try {
      const instructorId = req.user.id;
      const { title, description } = req.body;

      if (!title) {
        return res.status(400).json({ error: 'Title is required' });
      }

      const { data, error } = await supabase
        .from('courses')
        .insert({
          title,
          description: description || null,
          instructor_id: instructorId,
          status: 'pending_fa_approval',
        })
        .select()
        .single();

      if (error) {
        return res.status(500).json({ error: error.message });
      }

      res.status(201).json({
        message: 'Course submitted for FA approval',
        course: data,
      });
    } catch {
      res.status(500).json({ error: 'Failed to create course' });
    }
  }
);

/**
 * GET /instructor/courses
 * Instructor lists their courses
 */
router.get(
  '/',
  authMiddleware,
  requireRole('instructor'),
  async (req, res) => {
    try {
      const instructorId = req.user.id;

      const { data, error } = await supabase
        .from('courses')
        .select('*')
        .eq('instructor_id', instructorId)
        .eq('status', 'approved')
        .order('created_at', { ascending: false });

      if (error) {
        return res.status(500).json({ error: error.message });
      }

      res.json({ courses: data });
    } catch {
      res.status(500).json({ error: 'Failed to fetch courses' });
    }
  }
);

export default router;
