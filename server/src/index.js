import './env.js'; // MUST be first

import express from 'express';
import cors from 'cors';
// app.use(express.json());

// Supabase
import { supabase } from './supabaseClient.js';

// Middleware
import authMiddleware from './middleware/auth.js';

// Auth routes
import authRoutes from './routes/auth.js';

// Instructor routes
import instructorCoursesRoutes from './routes/instructor.courses.js';
import instructorEnrollmentsRoutes from './routes/instructor.enrollments.js';

// FA routes
import faCoursesRoutes from './routes/fa.courses.js';
import faEnrollmentsRoutes from './routes/fa.enrollments.js';

// Student routes
import studentCoursesRoutes from './routes/student.courses.js';
import studentEnrollmentsRoutes from './routes/student.enrollments.js';

import studentAvailableCourses from './routes/studentAvailableCourses.js';
import studentAcademicRecord from './routes/studentAcademicRecord.js';

import instructorCourses from './routes/instructor.courses.js';
import instructorEnrollments from './routes/instructor.enrollments.js';

import studentRoutes from './routes/student.js';

import systemRoutes from './routes/system.js';
import adminRoutes from './routes/admin.js';


const app = express();

/* ---------- Global Middleware ---------- */
app.use(cors());
app.use(express.json());

/* ---------- Health Check ---------- */
app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

/* ---------- Auth Routes ---------- */
app.use('/auth', authRoutes);

/* ---------- Auth Test (debug) ---------- */
app.get('/auth-test', authMiddleware, (req, res) => {
  res.json(req.user);
});

/* ---------- DB Test (debug) ---------- */
app.get('/db-test', async (req, res) => {
  const { data, error } = await supabase
    .from('profiles')
    .select('id')
    .limit(1);

  if (error) {
    return res.status(500).json({ error: error.message });
  }

  res.json({ connected: true, sample: data });
});

/* ---------- Instructor Routes ---------- */
app.use('/instructor/courses', instructorCoursesRoutes);
app.use('/instructor/enrollments', instructorEnrollmentsRoutes);

/* ---------- FA Routes ---------- */
app.use('/fa/courses', faCoursesRoutes);
app.use('/fa/enrollments', faEnrollmentsRoutes);

/* ---------- Student Routes ---------- */
app.use('/student/courses', studentCoursesRoutes);
app.use('/student/enrollments', studentEnrollmentsRoutes);

app.use('/student/available-courses', studentAvailableCourses);
app.use('/student/academic-record', studentAcademicRecord);

// app.use('/debug', debugSystemSettings);

app.use('/instructor/courses', instructorCourses);
app.use('/instructor/enrollments', instructorEnrollments);

app.use('/student', studentRoutes);


app.use('/system', systemRoutes);
app.use('/admin', adminRoutes);

/* ---------- Server ---------- */
const PORT = process.env.PORT || 8000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
