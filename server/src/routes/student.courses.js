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

router.get(
  '/:courseId/announcements',
  authMiddleware,
  requireRole(ROLES.STUDENT),
  async (req, res) => {
    try {
      const studentId = req.user.id;
      const { courseId } = req.params;

      const { data: enrollment, error: enrollmentError } = await supabase
        .from('course_enrollments')
        .select('id, status')
        .eq('course_id', courseId)
        .eq('student_id', studentId)
        .in('status', ['enrolled', 'completed'])
        .maybeSingle();

      if (enrollmentError) {
        return res.status(500).json({ error: enrollmentError.message });
      }

      if (!enrollment) {
        return res.status(403).json({
          error: 'Only enrolled students can view announcements for this course',
        });
      }

      const { data, error } = await supabase
        .from('course_announcements')
        .select('id, title, content, created_at')
        .eq('course_id', courseId)
        .order('created_at', { ascending: false });

      if (error) {
        return res.status(500).json({ error: error.message });
      }

      return res.json({ announcements: data || [] });
    } catch (err) {
      console.error(err);
      return res.status(500).json({ error: 'Failed to fetch announcements' });
    }
  }
);

router.get(
  '/:courseId/attendance',
  authMiddleware,
  requireRole(ROLES.STUDENT),
  async (req, res) => {
    try {
      const studentId = req.user.id;
      const { courseId } = req.params;

      const { data: enrollment, error: enrollmentError } = await supabase
        .from('course_enrollments')
        .select('id, status')
        .eq('course_id', courseId)
        .eq('student_id', studentId)
        .in('status', ['enrolled', 'completed'])
        .maybeSingle();

      if (enrollmentError) {
        return res.status(500).json({ error: enrollmentError.message });
      }

      if (!enrollment) {
        return res.status(403).json({
          error: 'Only enrolled students can view attendance for this course',
        });
      }

      const { data: classes, error: classError } = await supabase
        .from('course_classes')
        .select('id, class_date, topic, created_at')
        .eq('course_id', courseId)
        .order('class_date', { ascending: false })
        .order('created_at', { ascending: false });

      if (classError) {
        return res.status(500).json({ error: classError.message });
      }

      const classIds = (classes || []).map((c) => c.id);
      let attendanceRecords = [];

      if (classIds.length) {
        const { data: records, error: recordsError } = await supabase
          .from('course_attendance_records')
          .select('id, class_id, status, marked_at')
          .eq('course_enrollment_id', enrollment.id)
          .in('class_id', classIds);

        if (recordsError) {
          return res.status(500).json({ error: recordsError.message });
        }

        attendanceRecords = records || [];
      }

      const recordByClassId = {};
      attendanceRecords.forEach((record) => {
        recordByClassId[record.class_id] = record;
      });

      const presentCount = attendanceRecords.filter((r) => r.status === 'present').length;
      const absentCount = attendanceRecords.filter((r) => r.status === 'absent').length;
      const totalClasses = classes?.length || 0;

      const attendancePercentage =
        totalClasses === 0 ? 0 : Number(((presentCount / totalClasses) * 100).toFixed(2));

      const classAttendance = (classes || []).map((cls) => {
        const record = recordByClassId[cls.id];
        return {
          ...cls,
          attendance_status: record?.status || 'not_marked',
          marked_at: record?.marked_at || null,
        };
      });

      return res.json({
        summary: {
          total_classes: totalClasses,
          present_classes: presentCount,
          absent_classes: absentCount,
          not_marked_classes: Math.max(totalClasses - (presentCount + absentCount), 0),
          attendance_percentage: attendancePercentage,
        },
        classes: classAttendance,
      });
    } catch (err) {
      console.error(err);
      return res.status(500).json({ error: 'Failed to fetch attendance' });
    }
  }
);

export default router;
