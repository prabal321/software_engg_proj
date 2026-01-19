import express from 'express';
import authMiddleware from '../middleware/auth.js';
import { requireRole, ROLES } from '../middleware/roles.js';
import { supabase } from '../supabaseClient.js';

const router = express.Router();

/**
 * GET /fa/enrollments/pending
 * FA views enrollments awaiting final approval
 */
router.get(
  '/pending',
  authMiddleware,
  requireRole(ROLES.FA),
  async (req, res) => {
    try {
      const { data, error } = await supabase
        .from('course_enrollments')
        .select(`
          id,
          status,
          created_at,
          student:profiles!course_enrollments_student_id_fkey (
            id,
            full_name
          ),
          course:courses!course_enrollments_course_id_fkey (
            id,
            title
          )
        `)
        .eq('status', 'pending_fa_approval')
        .order('created_at', { ascending: false });

      if (error) {
        return res.status(500).json({ error: error.message });
      }

      res.json({ requests: data });
    } catch {
      res.status(500).json({ error: 'Failed to fetch FA enrollment requests' });
    }
  }
);

/**
 * PATCH /fa/enrollments/:id/approve
 * FA approves enrollment → enrolled
 */
router.patch(
  '/:id/approve',
  authMiddleware,
  requireRole(ROLES.FA),
  async (req, res) => {
    try {
      const enrollmentId = req.params.id;

      const { data: enrollment, error: fetchError } = await supabase
        .from('course_enrollments')
        .select('id, status')
        .eq('id', enrollmentId)
        .single();

      if (fetchError || !enrollment) {
        return res.status(404).json({ error: 'Enrollment not found' });
      }

      if (enrollment.status !== 'pending_fa_approval') {
        return res.status(400).json({
          error: `Cannot approve enrollment with status ${enrollment.status}`,
        });
      }

      const { data, error } = await supabase
        .from('course_enrollments')
        .update({ status: 'enrolled' })
        .eq('id', enrollmentId)
        .select()
        .single();

      if (error) {
        return res.status(500).json({ error: error.message });
      }

      res.json({
        message: 'Enrollment approved successfully',
        enrollment: data,
      });
    } catch {
      res.status(500).json({ error: 'Enrollment approval failed' });
    }
  }
);

/**
 * PATCH /fa/enrollments/:id/reject
 * FA rejects enrollment
 */
router.patch(
  '/:id/reject',
  authMiddleware,
  requireRole(ROLES.FA),
  async (req, res) => {
    try {
      const enrollmentId = req.params.id;

      const { data: enrollment, error: fetchError } = await supabase
        .from('course_enrollments')
        .select('id, status')
        .eq('id', enrollmentId)
        .single();

      if (fetchError || !enrollment) {
        return res.status(404).json({ error: 'Enrollment not found' });
      }

      if (enrollment.status !== 'pending_fa_approval') {
        return res.status(400).json({
          error: `Cannot reject enrollment with status ${enrollment.status}`,
        });
      }

      const { data, error } = await supabase
        .from('course_enrollments')
        .update({ status: 'rejected' })
        .eq('id', enrollmentId)
        .select()
        .single();

      if (error) {
        return res.status(500).json({ error: error.message });
      }

      res.json({
        message: 'Enrollment rejected',
        enrollment: data,
      });
    } catch {
      res.status(500).json({ error: 'Enrollment rejection failed' });
    }
  }
);

export default router;
