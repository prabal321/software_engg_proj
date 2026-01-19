import express from 'express';
import authMiddleware from '../middleware/auth.js';
import { requireRole, ROLES } from '../middleware/roles.js';
import { supabase } from '../supabaseClient.js';

const router = express.Router();

/**
 * GET /instructor/enrollments/requests
 * View pending enrollment requests for instructor's courses
 */
router.get(
  '/requests',
  authMiddleware,
  requireRole(ROLES.INSTRUCTOR),
  async (req, res) => {
    try {
      const instructorId = req.user.id;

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
            title,
            instructor_id
          )
        `)
        .eq('course.instructor_id', instructorId)
        .eq('status', 'pending_instructor_approval')
        .order('created_at', { ascending: false });

      if (error) {
        return res.status(500).json({ error: error.message });
      }

      res.json({ requests: data });
    } catch {
      res.status(500).json({ error: 'Failed to fetch enrollment requests' });
    }
  }
);

/**
 * PATCH /instructor/enrollments/:id/approve
 * Instructor approves enrollment → sent to FA
 */
router.patch(
  '/:id/approve',
  authMiddleware,
  requireRole(ROLES.INSTRUCTOR),
  async (req, res) => {
    try {
      const enrollmentId = req.params.id;
      const instructorId = req.user.id;

      // Fetch enrollment + course
      const { data: enrollment, error: fetchError } = await supabase
        .from('course_enrollments')
        .select(`
          id,
          status,
          course:courses!course_enrollments_course_id_fkey (
            instructor_id
          )
        `)
        .eq('id', enrollmentId)
        .single();

      if (fetchError || !enrollment) {
        return res.status(404).json({ error: 'Enrollment not found' });
      }

      if (enrollment.course.instructor_id !== instructorId) {
        return res.status(403).json({ error: 'Not authorized' });
      }

      if (enrollment.status !== 'pending_instructor_approval') {
        return res.status(400).json({
          error: `Cannot approve enrollment with status ${enrollment.status}`,
        });
      }

      const { data, error } = await supabase
        .from('course_enrollments')
        .update({ status: 'pending_fa_approval' })
        .eq('id', enrollmentId)
        .select()
        .single();

      if (error) {
        return res.status(500).json({ error: error.message });
      }

      res.json({
        message: 'Enrollment approved and sent to FA',
        enrollment: data,
      });
    } catch {
      res.status(500).json({ error: 'Enrollment approval failed' });
    }
  }
);

/**
 * PATCH /instructor/enrollments/:id/reject
 * Instructor rejects enrollment
 */
router.patch(
  '/:id/reject',
  authMiddleware,
  requireRole(ROLES.INSTRUCTOR),
  async (req, res) => {
    try {
      const enrollmentId = req.params.id;
      const instructorId = req.user.id;

      const { data: enrollment, error: fetchError } = await supabase
        .from('course_enrollments')
        .select(`
          id,
          status,
          course:courses!course_enrollments_course_id_fkey (
            instructor_id
          )
        `)
        .eq('id', enrollmentId)
        .single();

      if (fetchError || !enrollment) {
        return res.status(404).json({ error: 'Enrollment not found' });
      }

      if (enrollment.course.instructor_id !== instructorId) {
        return res.status(403).json({ error: 'Not authorized' });
      }

      if (enrollment.status !== 'pending_instructor_approval') {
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
