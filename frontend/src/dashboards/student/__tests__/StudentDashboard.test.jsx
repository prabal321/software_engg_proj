import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import StudentDashboard from '../StudentDashboard';

function jsonResponse(data, ok = true, status = 200) {
  return {
    ok,
    status,
    json: async () => data,
  };
}

describe('StudentDashboard announcements and attendance', () => {
  beforeEach(() => {
    localStorage.setItem('access_token', 'test-token');
  });

  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('shows new announcement indicator and renders attendance details', async () => {
    const announcements = [
      {
        id: 'ann-1',
        title: 'Quiz Notice',
        content: 'Quiz 1 starts at 9 AM.',
        created_at: '2026-04-26T09:00:00.000Z',
      },
    ];

    global.fetch = vi.fn(async (url) => {
      if (url.includes('/student/available-courses')) {
        return jsonResponse({
          semester: '2024-1',
          courses: [
            {
              course_id: 'course-1',
              title: 'Software Engineering',
              credits: 4,
              enrollment_status: 'enrolled',
            },
          ],
        });
      }

      if (url.includes('/student/profile')) {
        return jsonResponse({ cgpa: 8.5, credits_acc: 48 });
      }

      if (url.includes('/student/academic-record')) {
        return jsonResponse({ records: [] });
      }

      if (url.includes('/student/courses/course-1/announcements')) {
        return jsonResponse({ announcements });
      }

      if (url.includes('/student/courses/course-1/attendance')) {
        return jsonResponse({
          summary: {
            total_classes: 5,
            present_classes: 4,
            absent_classes: 1,
            not_marked_classes: 0,
            attendance_percentage: 80,
          },
          classes: [
            {
              id: 'class-1',
              class_date: '2026-04-20',
              topic: 'Introduction',
              attendance_status: 'present',
            },
            {
              id: 'class-2',
              class_date: '2026-04-22',
              topic: 'Requirement Engineering',
              attendance_status: 'absent',
            },
          ],
        });
      }

      return jsonResponse({});
    });

    render(<StudentDashboard onLogout={() => {}} />);

    expect(await screen.findByText('Software Engineering')).toBeInTheDocument();
    expect(await screen.findByText('New')).toBeInTheDocument();

    await userEvent.click(screen.getByText('View Attendance'));

    await waitFor(() => {
      expect(screen.getByText('Attendance:')).toBeInTheDocument();
      expect(screen.getByText('80%')).toBeInTheDocument();
      expect(screen.getByText(/Present: 4 \| Absent: 1/)).toBeInTheDocument();
      expect(screen.getByText('Topic: Introduction')).toBeInTheDocument();
      expect(screen.getByText('Topic: Requirement Engineering')).toBeInTheDocument();
    });

    await userEvent.click(screen.getByText('View Announcements'));

    await waitFor(() => {
      expect(screen.queryByText('New')).not.toBeInTheDocument();
      expect(screen.getByText('Quiz Notice')).toBeInTheDocument();
      expect(screen.getByText('Quiz 1 starts at 9 AM.')).toBeInTheDocument();
    });
  });

  it('does not show announcement or attendance actions for not requested courses', async () => {
    global.fetch = vi.fn(async (url) => {
      if (url.includes('/student/available-courses')) {
        return jsonResponse({
          semester: '2024-1',
          courses: [
            {
              course_id: 'course-1',
              title: 'Operating Systems',
              credits: 4,
              enrollment_status: 'not_requested',
            },
          ],
        });
      }

      if (url.includes('/student/profile')) return jsonResponse({ cgpa: 8.2, credits_acc: 40 });
      if (url.includes('/student/academic-record')) return jsonResponse({ records: [] });

      return jsonResponse({});
    });

    render(<StudentDashboard onLogout={() => {}} />);

    expect(await screen.findByText('Operating Systems')).toBeInTheDocument();
    expect(screen.queryByText('View Announcements')).not.toBeInTheDocument();
    expect(screen.queryByText('View Attendance')).not.toBeInTheDocument();
  });

  it('shows empty-state message when no announcements are available', async () => {
    global.fetch = vi.fn(async (url) => {
      if (url.includes('/student/available-courses')) {
        return jsonResponse({
          semester: '2024-1',
          courses: [
            {
              course_id: 'course-1',
              title: 'Computer Networks',
              credits: 3,
              enrollment_status: 'enrolled',
            },
          ],
        });
      }

      if (url.includes('/student/profile')) return jsonResponse({ cgpa: 8.2, credits_acc: 40 });
      if (url.includes('/student/academic-record')) return jsonResponse({ records: [] });
      if (url.includes('/student/courses/course-1/announcements')) return jsonResponse({ announcements: [] });

      return jsonResponse({});
    });

    render(<StudentDashboard onLogout={() => {}} />);

    expect(await screen.findByText('Computer Networks')).toBeInTheDocument();
    await userEvent.click(screen.getByText('View Announcements'));

    await waitFor(() => {
      expect(screen.getByText('No announcements yet.')).toBeInTheDocument();
    });
  });
});
