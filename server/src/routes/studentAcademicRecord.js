import express from 'express';
import authMiddleware from '../middleware/auth.js';
import { requireRole } from '../middleware/roles.js';
import { supabase } from '../supabaseClient.js';

const router = express.Router();

/**
 * GET /student/academic-record
 */
router.get(
  '/',
  authMiddleware,
  requireRole('student'),
  async (req, res) => {
    try {
      const studentId = req.user.id;

      // 1️⃣ Fetch all completed enrollments with grades
      const { data, error } = await supabase
        .from('course_enrollments')
        .select(`
          grade_letter,
          grade_points,
          courses (
            title,
            credits,
            semester
          )
        `)
        .eq('student_id', studentId)
        .not('grade_points', 'is', null);

      if (error) {
        return res.status(500).json({ error: error.message });
      }

      // 2️⃣ Group by semester
      const semesterMap = {};
      let totalPoints = 0;
      let totalCredits = 0;

      data.forEach((row) => {
        const sem = row.courses.semester;

        if (!semesterMap[sem]) {
          semesterMap[sem] = {
            semester: sem,
            courses: [],
            points: 0,
            credits: 0,
          };
        }

        const pts = row.grade_points * row.courses.credits;

        semesterMap[sem].courses.push({
          title: row.courses.title,
          credits: row.courses.credits,
          grade_letter: row.grade_letter,
          grade_points: row.grade_points,
        });

        semesterMap[sem].points += pts;
        semesterMap[sem].credits += row.courses.credits;

        totalPoints += pts;
        totalCredits += row.courses.credits;
      });

      // 3️⃣ Build response
      const records = Object.values(semesterMap).map((s) => ({
        semester: s.semester,
        sgpa: Number((s.points / s.credits).toFixed(2)),
        courses: s.courses,
      }));

      const cgpa =
        totalCredits === 0
          ? 0
          : Number((totalPoints / totalCredits).toFixed(2));

      res.json({
        cgpa,
        records,
      });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Failed to load academic record' });
    }
  }
);

export default router;
