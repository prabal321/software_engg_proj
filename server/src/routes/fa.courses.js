import express from 'express';
import authMiddleware from '../middleware/auth.js';
import { requireRole, ROLES } from '../middleware/roles.js';
import { supabase } from '../supabaseClient.js';

const router = express.Router();

/**
 * GET /fa/courses/pending
 * FA views courses pending approval
 */
router.get(
  '/pending',
  authMiddleware,
  requireRole(ROLES.FA),
  async (req, res) => {
    try {
      const { data, error } = await supabase
        .from('courses')
        .select(`
          id,
          title,
          status,
          created_at,
          instructor:profiles!courses_instructor_id_fkey (
            id,
            full_name
          )
        `)
        .eq('status', 'pending_fa_approval')
        .order('created_at', { ascending: false });

      if (error) {
        return res.status(500).json({ error: error.message });
      }

      res.json({ courses: data });
    } catch {
      res.status(500).json({ error: 'Failed to fetch pending courses' });
    }
  }
);

/**
 * PATCH /fa/courses/:id/approve
 * FA approves a course
 */
router.patch(
  '/:id/approve',
  authMiddleware,
  requireRole(ROLES.FA),
  async (req, res) => {
    try {
      const courseId = req.params.id;

      // 1️⃣ Fetch course
      const { data: course, error: fetchError } = await supabase
        .from('courses')
        .select('id, status')
        .eq('id', courseId)
        .single();

      if (fetchError || !course) {
        return res.status(404).json({ error: 'Course not found' });
      }

      if (course.status !== 'pending_fa_approval') {
        return res.status(400).json({
          error: `Cannot approve course with status ${course.status}`,
        });
      }

      // 2️⃣ Approve
      const { data, error } = await supabase
        .from('courses')
        .update({ status: 'approved' })
        .eq('id', courseId)
        .select()
        .single();

      if (error) {
        return res.status(500).json({ error: error.message });
      }

      res.json({
        message: 'Course approved successfully',
        course: data,
      });
    } catch {
      res.status(500).json({ error: 'Course approval failed' });
    }
  }
);

/**
 * PATCH /fa/courses/:id/reject
 * FA rejects a course (status only)
 */
router.patch(
  '/:id/reject',
  authMiddleware,
  requireRole(ROLES.FA),
  async (req, res) => {
    try {
      const courseId = req.params.id;

      const { data: course, error: fetchError } = await supabase
        .from('courses')
        .select('id, status')
        .eq('id', courseId)
        .single();

      if (fetchError || !course) {
        return res.status(404).json({ error: 'Course not found' });
      }

      if (course.status !== 'pending_fa_approval') {
        return res.status(400).json({
          error: `Cannot reject course with status ${course.status}`,
        });
      }

      const { data, error } = await supabase
        .from('courses')
        .update({ status: 'rejected' })
        .eq('id', courseId)
        .select()
        .single();

      if (error) {
        return res.status(500).json({ error: error.message });
      }

      res.json({
        message: 'Course rejected',
        course: data,
      });
    } catch {
      res.status(500).json({ error: 'Course rejection failed' });
    }
  }
);

export default router;
