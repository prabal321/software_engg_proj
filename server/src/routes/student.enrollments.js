import express from 'express';
import authMiddleware from '../middleware/auth.js';
import { requireRole, ROLES } from '../middleware/roles.js';
import { supabase } from '../supabaseClient.js';

const router = express.Router();

/**
 * POST /student/enrollments
 * Student requests enrollment in a course
 */
router.post(
  '/',
  authMiddleware,
  requireRole(ROLES.STUDENT),
  async (req, res) => {
    try {
      const studentId = req.user.id;
      const { course_id } = req.body;

      if (!course_id) {
        return res.status(400).json({ error: 'course_id is required' });
      }

      // Check course exists and is approved
      const { data: course, error: courseError } = await supabase
        .from('courses')
        .select('id, status')
        .eq('id', course_id)
        .single();

      if (courseError || !course) {
        return res.status(404).json({ error: 'Course not found' });
      }

      if (course.status !== 'approved') {
        return res
          .status(400)
          .json({ error: 'Course is not open for enrollment' });
      }

      // Prevent duplicate enrollment
      const { data: existing } = await supabase
        .from('course_enrollments')
        .select('id, status')
        .eq('student_id', studentId)
        .eq('course_id', course_id)
        .maybeSingle();

      if (existing) {
        return res.status(400).json({
          error: `Enrollment already exists with status ${existing.status}`,
        });
      }

      // Create enrollment request
      const { data, error } = await supabase
        .from('course_enrollments')
        .insert({
          student_id: studentId,
          course_id,
          status: 'pending_instructor_approval',
        })
        .select()
        .single();

      if (error) {
        return res.status(500).json({ error: error.message });
      }

      res.status(201).json({
        message: 'Enrollment request sent to instructor',
        enrollment: data,
      });
    } catch {
      res.status(500).json({ error: 'Enrollment request failed' });
    }
  }
);

/**
 * PATCH /student/enrollments/:id/drop
 * Student drops a course at any stage
 */
router.patch(
    '/:id/drop',
    authMiddleware,
    requireRole(ROLES.STUDENT),
    async (req, res) => {
      try {
        const enrollmentId = req.params.id;
        const studentId = req.user.id;
  
        // Fetch enrollment
        const { data: enrollment, error: fetchError } = await supabase
          .from('course_enrollments')
          .select('id, status, student_id')
          .eq('id', enrollmentId)
          .single();
  
        if (fetchError || !enrollment) {
          return res.status(404).json({ error: 'Enrollment not found' });
        }
  
        // Ensure student owns this enrollment
        if (enrollment.student_id !== studentId) {
          return res.status(403).json({ error: 'Not authorized' });
        }
  
        // Cannot drop rejected enrollment
        if (enrollment.status === 'rejected') {
          return res
            .status(400)
            .json({ error: 'Cannot drop a rejected enrollment' });
        }
  
        // Already dropped
        if (enrollment.status === 'dropped') {
          return res
            .status(400)
            .json({ error: 'Enrollment already dropped' });
        }
  
        // Update status to dropped
        const { data, error } = await supabase
          .from('course_enrollments')
          .update({ status: 'dropped' })
          .eq('id', enrollmentId)
          .select()
          .single();
  
        if (error) {
          return res.status(500).json({ error: error.message });
        }
  
        res.json({
          message: 'Course dropped successfully',
          enrollment: data,
        });
      } catch {
        res.status(500).json({ error: 'Failed to drop course' });
      }
    }
  );
  


export default router;
