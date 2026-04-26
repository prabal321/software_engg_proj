import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import InstructorDashboard from '../InstructorDashboard';

function jsonResponse(data, ok = true, status = 200) {
  return {
    ok,
    status,
    json: async () => data,
  };
}

describe('InstructorDashboard announcements', () => {
  beforeEach(() => {
    localStorage.setItem('access_token', 'test-token');
  });

  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('posts a new announcement for a selected course', async () => {
    const announcements = [];

    global.fetch = vi.fn(async (url, options = {}) => {
      const method = options.method || 'GET';

      if (url.includes('/system/current-semester')) {
        return jsonResponse({ semester: '2024-1' });
      }

      if (url.endsWith('/instructor/courses') && method === 'GET') {
        return jsonResponse({
          courses: [
            {
              id: 'course-1',
              title: 'Software Engineering',
              description: 'Core course',
              credits: 4,
              semester: '2024-1',
              status: 'approved',
              created_at: '2026-04-26T10:00:00.000Z',
            },
          ],
        });
      }

      if (url.includes('/instructor/enrollments/requests')) {
        return jsonResponse({ requests: [] });
      }

      if (url.includes('/instructor/courses/course-1/students')) {
        return jsonResponse({ students: [] });
      }

      if (url.includes('/instructor/courses/course-1/announcements') && method === 'GET') {
        return jsonResponse({ announcements });
      }

      if (url.includes('/instructor/courses/course-1/announcements') && method === 'POST') {
        const body = JSON.parse(options.body);
        const newAnnouncement = {
          id: `ann-${announcements.length + 1}`,
          title: body.title,
          content: body.content,
          created_at: '2026-04-26T11:00:00.000Z',
        };
        announcements.unshift(newAnnouncement);

        return jsonResponse({
          message: 'Announcement posted',
          announcement: newAnnouncement,
        });
      }

      return jsonResponse({});
    });

    render(<InstructorDashboard onLogout={() => {}} />);

    const courseCard = await screen.findByText('Software Engineering');
    await userEvent.click(courseCard);

    await userEvent.click(await screen.findByText('Announcements'));

    await userEvent.type(screen.getByPlaceholderText('Title'), 'Midterm Schedule');
    await userEvent.type(screen.getByPlaceholderText('Announcement content'), 'Midterm will be held on Monday.');
    await userEvent.click(screen.getByRole('button', { name: 'Post Announcement' }));

    await waitFor(() => {
      expect(screen.getByText('Midterm Schedule')).toBeInTheDocument();
      expect(screen.getByText('Midterm will be held on Monday.')).toBeInTheDocument();
    });

    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringContaining('/instructor/courses/course-1/announcements'),
      expect.objectContaining({ method: 'POST' })
    );
  });

  it('adds a class and marks attendance for enrolled students', async () => {
    const students = [
      {
        id: 'enroll-1',
        profile: {
          full_name: 'Alice Sharma',
          student: {
            entry_number: 'B22CS001',
            batch: 2022,
            branch: 'CSE',
          },
        },
      },
      {
        id: 'enroll-2',
        profile: {
          full_name: 'Bob Kumar',
          student: {
            entry_number: 'B22CS002',
            batch: 2022,
            branch: 'CSE',
          },
        },
      },
    ];

    const classes = [];
    const recordsByClass = {};

    global.fetch = vi.fn(async (url, options = {}) => {
      const method = options.method || 'GET';

      if (url.includes('/system/current-semester')) {
        return jsonResponse({ semester: '2024-1' });
      }

      if (url.endsWith('/instructor/courses') && method === 'GET') {
        return jsonResponse({
          courses: [
            {
              id: 'course-1',
              title: 'Software Engineering',
              description: 'Core course',
              credits: 4,
              semester: '2024-1',
              status: 'approved',
              created_at: '2026-04-26T10:00:00.000Z',
            },
          ],
        });
      }

      if (url.includes('/instructor/enrollments/requests')) {
        return jsonResponse({ requests: [] });
      }

      if (url.includes('/instructor/courses/course-1/students')) {
        return jsonResponse({ students });
      }

      if (url.includes('/instructor/courses/course-1/attendance') && method === 'GET') {
        return jsonResponse({
          students,
          classes: classes.map((cls) => ({
            ...cls,
            records: recordsByClass[cls.id] || [],
          })),
        });
      }

      if (url.includes('/instructor/courses/course-1/attendance/classes') && method === 'POST') {
        const body = JSON.parse(options.body);
        const createdClass = {
          id: `class-${classes.length + 1}`,
          course_id: 'course-1',
          class_date: body.class_date,
          topic: body.topic,
          created_at: '2026-04-26T12:00:00.000Z',
        };
        classes.unshift(createdClass);
        return jsonResponse({ class: createdClass }, true, 201);
      }

      if (url.includes('/attendance/classes/class-1/records') && method === 'PATCH') {
        const body = JSON.parse(options.body);
        recordsByClass['class-1'] = body.records.map((r) => ({
          id: `record-${r.course_enrollment_id}`,
          class_id: 'class-1',
          course_enrollment_id: r.course_enrollment_id,
          status: r.status,
          marked_at: '2026-04-26T12:10:00.000Z',
          marked_by: 'instructor-1',
        }));

        return jsonResponse({
          message: 'Attendance updated',
          records: recordsByClass['class-1'],
        });
      }

      return jsonResponse({ announcements: [] });
    });

    render(<InstructorDashboard onLogout={() => {}} />);

    const courseCard = await screen.findByText('Software Engineering');
    await userEvent.click(courseCard);

    await userEvent.click(await screen.findByText('Attendance'));

    await userEvent.type(screen.getByPlaceholderText('Topic (optional)'), 'Testing attendance flow');

    const dateInput = screen.getByDisplayValue('');
    await userEvent.type(dateInput, '2026-04-26');

    await userEvent.click(screen.getByRole('button', { name: 'Add Class' }));

    const classHeader = await screen.findByText('Class Date: 2026-04-26');
    expect(classHeader).toBeInTheDocument();

    const aliceRow = screen.getByText('Alice Sharma').closest('div.border-t');
    const aliceSelect = within(aliceRow).getByRole('combobox');
    await userEvent.selectOptions(aliceSelect, 'absent');

    await userEvent.click(screen.getByRole('button', { name: 'Save Attendance' }));

    await waitFor(() => {
      const patchCall = global.fetch.mock.calls.find(
        ([callUrl, callOptions]) =>
          callUrl.includes('/attendance/classes/class-1/records') &&
          callOptions?.method === 'PATCH'
      );

      expect(patchCall).toBeTruthy();

      const patchBody = JSON.parse(patchCall[1].body);
      expect(patchBody.records).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ course_enrollment_id: 'enroll-1', status: 'absent' }),
          expect.objectContaining({ course_enrollment_id: 'enroll-2', status: 'present' }),
        ])
      );
    });
  });

  it('shows validation when posting announcement without title/content', async () => {
    global.fetch = vi.fn(async (url, options = {}) => {
      const method = options.method || 'GET';

      if (url.includes('/system/current-semester')) return jsonResponse({ semester: '2024-1' });

      if (url.endsWith('/instructor/courses') && method === 'GET') {
        return jsonResponse({
          courses: [
            {
              id: 'course-1',
              title: 'Software Engineering',
              credits: 4,
              semester: '2024-1',
              status: 'approved',
              created_at: '2026-04-26T10:00:00.000Z',
            },
          ],
        });
      }

      if (url.includes('/instructor/enrollments/requests')) return jsonResponse({ requests: [] });
      if (url.includes('/instructor/courses/course-1/students')) return jsonResponse({ students: [] });
      if (url.includes('/instructor/courses/course-1/announcements') && method === 'GET') return jsonResponse({ announcements: [] });

      return jsonResponse({});
    });

    render(<InstructorDashboard onLogout={() => {}} />);

    const courseCard = await screen.findByText('Software Engineering');
    await userEvent.click(courseCard);
    await userEvent.click(await screen.findByText('Announcements'));
    await userEvent.click(screen.getByRole('button', { name: 'Post Announcement' }));

    expect(screen.getByText('Title and content are required')).toBeInTheDocument();

    const postCalls = global.fetch.mock.calls.filter(
      ([callUrl, callOptions]) =>
        callUrl.includes('/instructor/courses/course-1/announcements') &&
        callOptions?.method === 'POST'
    );
    expect(postCalls).toHaveLength(0);
  });

  it('shows validation when adding class without date', async () => {
    global.fetch = vi.fn(async (url, options = {}) => {
      const method = options.method || 'GET';

      if (url.includes('/system/current-semester')) return jsonResponse({ semester: '2024-1' });

      if (url.endsWith('/instructor/courses') && method === 'GET') {
        return jsonResponse({
          courses: [
            {
              id: 'course-1',
              title: 'Software Engineering',
              credits: 4,
              semester: '2024-1',
              status: 'approved',
              created_at: '2026-04-26T10:00:00.000Z',
            },
          ],
        });
      }

      if (url.includes('/instructor/enrollments/requests')) return jsonResponse({ requests: [] });
      if (url.includes('/instructor/courses/course-1/students')) return jsonResponse({ students: [] });
      if (url.includes('/instructor/courses/course-1/attendance') && method === 'GET') {
        return jsonResponse({ students: [], classes: [] });
      }

      return jsonResponse({});
    });

    render(<InstructorDashboard onLogout={() => {}} />);

    const courseCard = await screen.findByText('Software Engineering');
    await userEvent.click(courseCard);
    await userEvent.click(await screen.findByText('Attendance'));
    await userEvent.type(screen.getByPlaceholderText('Topic (optional)'), 'No date test');
    await userEvent.click(screen.getByRole('button', { name: 'Add Class' }));

    expect(screen.getByText('Please select a class date')).toBeInTheDocument();

    const createClassCalls = global.fetch.mock.calls.filter(
      ([callUrl, callOptions]) =>
        callUrl.includes('/attendance/classes') &&
        callOptions?.method === 'POST'
    );
    expect(createClassCalls).toHaveLength(0);
  });
});
