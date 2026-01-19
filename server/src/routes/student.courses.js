import express from 'express';
import authMiddleware from '../middleware/auth.js';
import { requireRole, ROLES } from '../middleware/roles.js';
import { supabase } from '../supabaseClient.js';

const router = express.Router();

/**
 * GET /student/courses
 * List all courses with enrollment status for the logged-in student
 */
router.get(
  '/',
  authMiddleware,
  requireRole(ROLES.STUDENT),
  async (req, res) => {
    const studentId = req.user.id;

    const { data, error } = await supabase
      .from('courses')
      .select(`
        id,
        title,
        status,
        created_at,
        course_enrollments (
          student_id,
          status
        )
      `)
      .eq('status', 'approved')
      .order('created_at', { ascending: false });

    if (error) {
      return res.status(500).json({ error: error.message });
    }

    const courses = data.map((course) => {
        const enrollment = course.course_enrollments.find(
          (e) => e.student_id === studentId
        );
      
        return {
          course_id: course.id,
          title: course.title,
          course_status: course.status,
          enrollment_id: enrollment ? enrollment.id : null, 
          enrollment_status: enrollment ? enrollment.status : 'not_requested',
        };
      });
      

    res.json({ courses });
  }
);

export default router;
