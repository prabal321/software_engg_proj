import express from 'express';
import authMiddleware from '../middleware/auth.js';
import { requireRole } from '../middleware/roles.js';
import { supabase } from '../supabaseClient.js';

const router = express.Router();

/**
 * GET /student/available-courses
 */
router.get(
  '/',
  authMiddleware,
  requireRole('student'),
  async (req, res) => {
    try {
      const studentId = req.user.id;

      // 1️⃣ Get current semester (key-value table)
      const { data: semData, error: semError } = await supabase
        .from('system_settings')
        .select('value')
        .eq('key', 'current_semester')
        .limit(1);

      if (semError || !semData?.length) {
        return res.status(500).json({ error: 'Semester not configured' });
      }

      const currentSemester = semData[0].value;

      // 2️⃣ Get approved courses of current semester
      const { data: courses, error: courseError } = await supabase
        .from('courses')
        .select('id, title, credits')
        .eq('status', 'approved')
        .eq('semester', currentSemester);

      if (courseError) {
        return res.status(500).json({ error: courseError.message });
      }

      // 3️⃣ Get student's enrollments
      const { data: enrollments, error: enrollError } = await supabase
        .from('course_enrollments')
        .select('course_id, status')
        .eq('student_id', studentId);

      if (enrollError) {
        return res.status(500).json({ error: enrollError.message });
      }

      const enrollmentMap = {};
      enrollments.forEach((e) => {
        enrollmentMap[e.course_id] = e.status;
      });

      // 4️⃣ Build response
      const response = courses.map((c) => ({
        course_id: c.id,
        title: c.title,
        credits: c.credits,
        enrollment_status: enrollmentMap[c.id] || 'not_requested',
      }));

      res.json({
        semester: currentSemester,
        courses: response,
      });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Failed to load available courses' });
    }
  }
);

export default router;
