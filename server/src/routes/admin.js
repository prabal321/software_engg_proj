import express from 'express';
import authMiddleware from '../middleware/auth.js';
import { requireRole } from '../middleware/roles.js';
import { supabase } from '../supabaseClient.js';

const router = express.Router();

async function safeSelect(queryPromise, fallback = []) {
  const { data, error } = await queryPromise;

  if (error) {
    // Allow dashboard to load even when optional feature tables are not created yet.
    if (error.code === '42P01' || (error.message || '').toLowerCase().includes('does not exist')) {
      return fallback;
    }
    throw error;
  }

  return data || fallback;
}

router.get('/overview', authMiddleware, requireRole('admin'), async (req, res) => {
  try {
    const [profiles, courses, enrollments, announcements, classes, attendanceRecords, semesterData] = await Promise.all([
      safeSelect(
        supabase
          .from('profiles')
          .select('id, role, created_at')
      ),
      safeSelect(
        supabase
          .from('courses')
          .select('id, title, status, semester, created_at')
      ),
      safeSelect(
        supabase
          .from('course_enrollments')
          .select('id, status, created_at')
      ),
      safeSelect(
        supabase
          .from('course_announcements')
          .select('id, title, created_at, course_id')
      ),
      safeSelect(
        supabase
          .from('course_classes')
          .select('id, created_at')
      ),
      safeSelect(
        supabase
          .from('course_attendance_records')
          .select('id, status, marked_at')
      ),
      safeSelect(
        supabase
          .from('system_settings')
          .select('value')
          .eq('key', 'current_semester')
          .limit(1),
        []
      ),
    ]);

    const usersByRole = profiles.reduce((acc, profile) => {
      acc[profile.role] = (acc[profile.role] || 0) + 1;
      return acc;
    }, {});

    const coursesByStatus = courses.reduce((acc, course) => {
      acc[course.status] = (acc[course.status] || 0) + 1;
      return acc;
    }, {});

    const enrollmentsByStatus = enrollments.reduce((acc, enrollment) => {
      acc[enrollment.status] = (acc[enrollment.status] || 0) + 1;
      return acc;
    }, {});

    const recentActivity = [
      ...courses.map((course) => ({
        id: `course-${course.id}`,
        type: 'course_created',
        label: `Course created: ${course.title}`,
        at: course.created_at,
      })),
      ...enrollments.map((enrollment) => ({
        id: `enrollment-${enrollment.id}`,
        type: 'enrollment_update',
        label: `Enrollment status: ${enrollment.status.replaceAll('_', ' ')}`,
        at: enrollment.created_at,
      })),
      ...announcements.map((announcement) => ({
        id: `announcement-${announcement.id}`,
        type: 'announcement_posted',
        label: `Announcement posted: ${announcement.title}`,
        at: announcement.created_at,
      })),
    ]
      .filter((entry) => entry.at)
      .sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime())
      .slice(0, 12);

    return res.json({
      current_semester: semesterData[0]?.value || null,
      summary: {
        total_users: profiles.length,
        users_by_role: usersByRole,
        total_courses: courses.length,
        courses_by_status: coursesByStatus,
        total_enrollments: enrollments.length,
        enrollments_by_status: enrollmentsByStatus,
        total_announcements: announcements.length,
        total_classes: classes.length,
        total_attendance_records: attendanceRecords.length,
      },
      recent_activity: recentActivity,
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to fetch admin overview' });
  }
});

router.get('/courses', authMiddleware, requireRole('admin'), async (req, res) => {
  try {
    const courses = await safeSelect(
      supabase
        .from('courses')
        .select(`
          id,
          title,
          description,
          credits,
          semester,
          status,
          created_at,
          instructor:profiles!courses_instructor_id_fkey (
            id,
            full_name
          ),
          course_enrollments (
            status
          )
        `)
        .order('created_at', { ascending: false })
    );

    const mapped = courses.map((course) => {
      const enrollmentStats = (course.course_enrollments || []).reduce((acc, item) => {
        acc[item.status] = (acc[item.status] || 0) + 1;
        return acc;
      }, {});

      return {
        ...course,
        enrollment_stats: enrollmentStats,
      };
    });

    return res.json({ courses: mapped });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to fetch courses' });
  }
});

router.get('/enrollments', authMiddleware, requireRole('admin'), async (req, res) => {
  try {
    const enrollments = await safeSelect(
      supabase
        .from('course_enrollments')
        .select(`
          id,
          status,
          grade_letter,
          grade_points,
          created_at,
          student:profiles!course_enrollments_student_id_fkey (
            id,
            full_name
          ),
          course:courses!course_enrollments_course_id_fkey (
            id,
            title,
            semester
          )
        `)
        .order('created_at', { ascending: false })
    );

    return res.json({ enrollments });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to fetch enrollments' });
  }
});

router.get('/users', authMiddleware, requireRole('admin'), async (req, res) => {
  try {
    const [profiles, students] = await Promise.all([
      safeSelect(
        supabase
          .from('profiles')
          .select('id, full_name, role, created_at')
          .order('created_at', { ascending: false })
      ),
      safeSelect(
        supabase
          .from('students')
          .select('user_id, entry_number, branch, batch, cgpa, credits_acc')
      ),
    ]);

    const studentsByUserId = students.reduce((acc, student) => {
      acc[student.user_id] = student;
      return acc;
    }, {});

    const users = profiles.map((profile) => ({
      ...profile,
      student_profile: studentsByUserId[profile.id] || null,
    }));

    return res.json({ users });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to fetch users' });
  }
});

router.get('/announcements', authMiddleware, requireRole('admin'), async (req, res) => {
  try {
    const announcements = await safeSelect(
      supabase
        .from('course_announcements')
        .select(`
          id,
          title,
          content,
          created_at,
          course:courses!course_announcements_course_id_fkey (
            id,
            title,
            semester
          ),
          creator:profiles!course_announcements_created_by_fkey (
            id,
            full_name
          )
        `)
        .order('created_at', { ascending: false })
    );

    return res.json({ announcements });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to fetch announcements' });
  }
});

export default router;
