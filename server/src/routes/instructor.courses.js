import express from 'express';
import authMiddleware from '../middleware/auth.js';
import { requireRole } from '../middleware/roles.js';
import { supabase } from '../supabaseClient.js';

const router = express.Router();

const ATTENDANCE_STATUS = new Set(['present', 'absent']);

async function assertInstructorOwnsCourse(courseId, instructorId) {
  const { data: course, error } = await supabase
    .from('courses')
    .select('id, instructor_id')
    .eq('id', courseId)
    .single();

  if (error || !course) {
    return { ok: false, status: 404, error: 'Course not found' };
  }

  if (course.instructor_id !== instructorId) {
    return { ok: false, status: 403, error: 'Not authorized for this course' };
  }

  return { ok: true, course };
}

/**
 * POST /instructor/courses
 * Instructor creates a course
 */
router.post(
  '/',
  authMiddleware,
  requireRole('instructor'),
  async (req, res) => {
    try {
      const instructorId = req.user.id;
      const { title, description, credits } = req.body;

      if (!title || title.trim() === '') {
        return res.status(400).json({ error: 'Title is required' });
      }

      if (!credits || credits <= 0) {
        return res.status(400).json({ error: 'Valid credits are required' });
      }

      // ✅ CORRECT FOR key–value system_settings
      const { data: settings, error: settingsError } = await supabase
        .from('system_settings')
        .select('value')
        .eq('key', 'current_semester')
        .limit(1);

      if (settingsError || !settings || settings.length === 0) {
        return res.status(500).json({ error: 'Current semester not configured' });
      }

      const semester = settings[0].value; // '2024-1'

      const { data: course, error } = await supabase
        .from('courses')
        .insert({
          title,
          description: description || null,
          credits,
          semester,
          instructor_id: instructorId,
          status: 'pending_fa_approval',
        })
        .select()
        .single();

      if (error) {
        return res.status(500).json({ error: error.message });
      }

      return res.status(201).json({
        message: 'Course submitted for FA approval',
        course,
      });
    } catch (err) {
      console.error(err);
      return res.status(500).json({ error: 'Failed to create course' });
    }
  }
);
/**
 * GET /instructor/courses
 * Instructor views all their courses with status
 */
router.get(
  '/',
  authMiddleware,
  requireRole('instructor'),
  async (req, res) => {
    try {
      const instructorId = req.user.id;

      const { data: courses, error } = await supabase
        .from('courses')
        .select(`
          id,
          title,
          description,
          credits,
          semester,
          status,
          created_at
        `)
        .eq('instructor_id', instructorId)
        .order('created_at', { ascending: false });

      if (error) {
        return res.status(500).json({ error: error.message });
      }

      return res.json({ courses });
    } catch {
      return res.status(500).json({ error: 'Failed to fetch courses' });
    }
  }
);

router.get(
  '/:courseId/students',
  authMiddleware,
  requireRole('instructor'),
  async (req, res) => {
    try {
      const { courseId } = req.params;

      const { data, error } = await supabase
        .from('course_enrollments')
        .select(`
          id,
          status,
          grade_letter,
          grade_points,
          profile:profiles (
            id,
            full_name,
            student:students (
              entry_number,
              branch,
              batch
            )
          )
        `)
        .eq('course_id', courseId)
        .in('status', ['enrolled', 'completed']);

      if (error) {
        return res.status(500).json({ error: error.message });
      }

      return res.json({ students: data || [] });
    } catch (err) {
      console.error(err);
      return res.status(500).json({ error: 'Failed to fetch students' });
    }
  }
);

router.get(
  '/:courseId/announcements',
  authMiddleware,
  requireRole('instructor'),
  async (req, res) => {
    try {
      const { courseId } = req.params;
      const ownership = await assertInstructorOwnsCourse(courseId, req.user.id);
      if (!ownership.ok) {
        return res.status(ownership.status).json({ error: ownership.error });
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

router.post(
  '/:courseId/announcements',
  authMiddleware,
  requireRole('instructor'),
  async (req, res) => {
    try {
      const { courseId } = req.params;
      const { title, content } = req.body;

      if (!title || !title.trim()) {
        return res.status(400).json({ error: 'Title is required' });
      }

      if (!content || !content.trim()) {
        return res.status(400).json({ error: 'Content is required' });
      }

      const ownership = await assertInstructorOwnsCourse(courseId, req.user.id);
      if (!ownership.ok) {
        return res.status(ownership.status).json({ error: ownership.error });
      }

      const { data, error } = await supabase
        .from('course_announcements')
        .insert({
          course_id: courseId,
          title: title.trim(),
          content: content.trim(),
          created_by: req.user.id,
        })
        .select('id, title, content, created_at')
        .single();

      if (error) {
        return res.status(500).json({ error: error.message });
      }

      return res.status(201).json({
        message: 'Announcement posted',
        announcement: data,
      });
    } catch (err) {
      console.error(err);
      return res.status(500).json({ error: 'Failed to create announcement' });
    }
  }
);

router.get(
  '/:courseId/attendance',
  authMiddleware,
  requireRole('instructor'),
  async (req, res) => {
    try {
      const { courseId } = req.params;
      const ownership = await assertInstructorOwnsCourse(courseId, req.user.id);
      if (!ownership.ok) {
        return res.status(ownership.status).json({ error: ownership.error });
      }

      const { data: enrollments, error: enrollmentError } = await supabase
        .from('course_enrollments')
        .select(`
          id,
          status,
          student_id,
          profile:profiles!course_enrollments_student_id_fkey (
            id,
            full_name,
            student:students (
              entry_number,
              branch,
              batch
            )
          )
        `)
        .eq('course_id', courseId)
        .in('status', ['enrolled', 'completed'])
        .order('created_at', { ascending: true });

      if (enrollmentError) {
        return res.status(500).json({ error: enrollmentError.message });
      }

      const { data: classes, error: classError } = await supabase
        .from('course_classes')
        .select('id, course_id, class_date, topic, created_at')
        .eq('course_id', courseId)
        .order('class_date', { ascending: false })
        .order('created_at', { ascending: false });

      if (classError) {
        return res.status(500).json({ error: classError.message });
      }

      const classIds = (classes || []).map((c) => c.id);
      let records = [];

      if (classIds.length) {
        const { data: attendanceRecords, error: recordsError } = await supabase
          .from('course_attendance_records')
          .select('id, class_id, course_enrollment_id, status, marked_at, marked_by')
          .in('class_id', classIds);

        if (recordsError) {
          return res.status(500).json({ error: recordsError.message });
        }

        records = attendanceRecords || [];
      }

      const recordsByClass = {};
      for (const record of records) {
        if (!recordsByClass[record.class_id]) recordsByClass[record.class_id] = [];
        recordsByClass[record.class_id].push(record);
      }

      return res.json({
        students: enrollments || [],
        classes: (classes || []).map((cls) => ({
          ...cls,
          records: recordsByClass[cls.id] || [],
        })),
      });
    } catch (err) {
      console.error(err);
      return res.status(500).json({ error: 'Failed to fetch attendance data' });
    }
  }
);

router.post(
  '/:courseId/attendance/classes',
  authMiddleware,
  requireRole('instructor'),
  async (req, res) => {
    try {
      const { courseId } = req.params;
      const { class_date, topic } = req.body;

      if (!class_date) {
        return res.status(400).json({ error: 'class_date is required (YYYY-MM-DD)' });
      }

      const ownership = await assertInstructorOwnsCourse(courseId, req.user.id);
      if (!ownership.ok) {
        return res.status(ownership.status).json({ error: ownership.error });
      }

      const { data: createdClass, error } = await supabase
        .from('course_classes')
        .insert({
          course_id: courseId,
          class_date,
          topic: topic?.trim() || null,
          created_by: req.user.id,
        })
        .select('id, course_id, class_date, topic, created_at')
        .single();

      if (error) {
        return res.status(500).json({ error: error.message });
      }

      return res.status(201).json({
        message: 'Class scheduled successfully',
        class: createdClass,
      });
    } catch (err) {
      console.error(err);
      return res.status(500).json({ error: 'Failed to schedule class' });
    }
  }
);

router.patch(
  '/:courseId/attendance/classes/:classId/records',
  authMiddleware,
  requireRole('instructor'),
  async (req, res) => {
    try {
      const { courseId, classId } = req.params;
      const { records } = req.body;

      if (!Array.isArray(records) || records.length === 0) {
        return res.status(400).json({ error: 'records must be a non-empty array' });
      }

      const ownership = await assertInstructorOwnsCourse(courseId, req.user.id);
      if (!ownership.ok) {
        return res.status(ownership.status).json({ error: ownership.error });
      }

      const { data: attendanceClass, error: classError } = await supabase
        .from('course_classes')
        .select('id, course_id')
        .eq('id', classId)
        .single();

      if (classError || !attendanceClass) {
        return res.status(404).json({ error: 'Class not found' });
      }

      if (attendanceClass.course_id !== courseId) {
        return res.status(400).json({ error: 'Class does not belong to this course' });
      }

      const enrollmentIds = records.map((record) => record.course_enrollment_id);

      const { data: enrollments, error: enrollmentError } = await supabase
        .from('course_enrollments')
        .select('id')
        .eq('course_id', courseId)
        .in('status', ['enrolled', 'completed'])
        .in('id', enrollmentIds);

      if (enrollmentError) {
        return res.status(500).json({ error: enrollmentError.message });
      }

      const allowedEnrollmentIds = new Set((enrollments || []).map((e) => e.id));
      const invalidRecord = records.find(
        (record) =>
          !record.course_enrollment_id ||
          !ATTENDANCE_STATUS.has(record.status) ||
          !allowedEnrollmentIds.has(record.course_enrollment_id)
      );

      if (invalidRecord) {
        return res.status(400).json({ error: 'Invalid attendance payload' });
      }

      const payload = records.map((record) => ({
        class_id: classId,
        course_enrollment_id: record.course_enrollment_id,
        status: record.status,
        marked_by: req.user.id,
        marked_at: new Date().toISOString(),
      }));

      const { error: upsertError } = await supabase
        .from('course_attendance_records')
        .upsert(payload, { onConflict: 'class_id,course_enrollment_id' });

      if (upsertError) {
        return res.status(500).json({ error: upsertError.message });
      }

      return res.json({ message: 'Attendance updated successfully' });
    } catch (err) {
      console.error(err);
      return res.status(500).json({ error: 'Failed to update attendance records' });
    }
  }
);








export default router;
