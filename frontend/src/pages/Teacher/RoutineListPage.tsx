import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { routineService, type ExamRoutine } from '../../services/routine.service';

export default function RoutineListPage() {
  const navigate = useNavigate();
  const [routines, setRoutines] = useState<ExamRoutine[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [publishing, setPublishing] = useState<number | null>(null);
  const [deleting, setDeleting] = useState<number | null>(null);

  const fetchRoutines = async () => {
    try {
      setLoading(true);
      const data = await routineService.getAll();
      setRoutines(data);
    } catch {
      setError('Failed to load routines.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchRoutines(); }, []);

  const handleTogglePublish = async (routine: ExamRoutine) => {
    setPublishing(routine.id);
    try {
      if (routine.status === 'published') {
        await routineService.unpublish(routine.id);
      } else {
        await routineService.publish(routine.id);
      }
      fetchRoutines();
    } catch {
      alert('Failed to update routine status.');
    } finally {
      setPublishing(null);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Delete this routine? All seat allocations will be removed.')) return;
    setDeleting(id);
    try {
      await routineService.delete(id);
      setRoutines(prev => prev.filter(r => r.id !== id));
    } catch {
      alert('Failed to delete routine.');
    } finally {
      setDeleting(null);
    }
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-US', {
      weekday: 'short', year: 'numeric', month: 'short', day: 'numeric',
    });
  };

  const formatTime = (timeStr: string) => {
    const [h, m] = timeStr.split(':');
    const d = new Date();
    d.setHours(Number(h), Number(m));
    return d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 p-6">
      {/* Header */}
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Exam Routines</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            Manage exam schedules and room allocations
          </p>
        </div>
        <Link
          to="/teacher/routines/create"
          id="create-routine-btn"
          className="flex items-center gap-2 rounded-xl bg-brand-500 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-brand-500/30 hover:bg-brand-600 transition"
        >
          <span className="text-lg leading-none">+</span> New Routine
        </Link>
      </div>

      {error && (
        <div className="mb-6 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 px-4 py-3 text-sm text-red-600 dark:text-red-400">
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-24">
          <div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : routines.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 text-gray-400">
          <svg className="w-16 h-16 mb-4 opacity-30" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
          <p className="font-medium text-lg">No routines created yet</p>
          <p className="text-sm mt-1">Create your first exam routine to get started</p>
          <Link
            to="/teacher/routines/create"
            className="mt-5 rounded-xl bg-brand-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-600 transition"
          >
            Create Routine
          </Link>
        </div>
      ) : (
        <div className="grid gap-4">
          {routines.map(routine => (
            <div
              key={routine.id}
              className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm hover:shadow-md transition-shadow overflow-hidden"
            >
              <div className="p-5 sm:p-6">
                <div className="flex items-start justify-between gap-4">
                  {/* Left: Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className={`inline-flex items-center rounded-lg px-2.5 py-0.5 text-xs font-semibold ${
                        routine.status === 'published'
                          ? 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                          : 'bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400'
                      }`}>
                        {routine.status === 'published' ? '● Published' : '○ Draft'}
                      </span>
                      {routine.exam?.type && (
                        <span className="inline-flex items-center rounded-lg bg-brand-50 dark:bg-brand-500/10 px-2.5 py-0.5 text-xs font-semibold text-brand-600 dark:text-brand-400 capitalize">
                          {routine.exam.type}
                        </span>
                      )}
                    </div>

                    <h3 className="text-base font-bold text-gray-900 dark:text-white truncate">{routine.title}</h3>

                    {routine.exam?.course && (
                      <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
                        {routine.exam.course.code} — {routine.exam.course.name}
                      </p>
                    )}

                    {/* Schedule Details */}
                    <div className="flex flex-wrap gap-4 mt-3">
                      <div className="flex items-center gap-1.5 text-sm text-gray-600 dark:text-gray-300">
                        <svg className="w-4 h-4 text-brand-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                        <span>{formatDate(routine.exam_date)}</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-sm text-gray-600 dark:text-gray-300">
                        <svg className="w-4 h-4 text-brand-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        <span>{formatTime(routine.start_time)} – {formatTime(routine.end_time)}</span>
                      </div>
                      {routine.venue_building && (
                        <div className="flex items-center gap-1.5 text-sm text-gray-600 dark:text-gray-300">
                          <svg className="w-4 h-4 text-brand-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                          </svg>
                          <span>{routine.venue_building}</span>
                        </div>
                      )}
                    </div>

                    {/* Rooms summary */}
                    {routine.room_allocations && routine.room_allocations.length > 0 && (
                      <div className="flex flex-wrap gap-2 mt-3">
                        {routine.room_allocations.map(ra => (
                          <span key={ra.id} className="inline-flex items-center gap-1 rounded-lg bg-violet-50 dark:bg-violet-500/10 px-2.5 py-1 text-xs font-semibold text-violet-600 dark:text-violet-400">
                            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                            </svg>
                            Room {ra.room?.room_number} ({ra.capacity_used} seats)
                          </span>
                        ))}
                        {routine.seat_allocations_count !== undefined && (
                          <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 dark:bg-emerald-500/10 px-2.5 py-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                            {routine.seat_allocations_count} students allocated
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Right: Actions */}
                  <div className="flex flex-col sm:flex-row items-end sm:items-center gap-2 flex-shrink-0">
                    <button
                      id={`view-routine-${routine.id}`}
                      onClick={() => navigate(`/teacher/routines/${routine.id}`)}
                      className="rounded-xl bg-brand-50 dark:bg-brand-500/10 px-4 py-2 text-xs font-bold text-brand-500 hover:bg-brand-100 dark:hover:bg-brand-500/20 transition"
                    >
                      View Seat Chart
                    </button>
                    <button
                      id={`publish-routine-${routine.id}`}
                      onClick={() => handleTogglePublish(routine)}
                      disabled={publishing === routine.id}
                      className={`rounded-xl px-4 py-2 text-xs font-bold transition disabled:opacity-50 ${
                        routine.status === 'published'
                          ? 'bg-gray-100 dark:bg-gray-800 text-gray-500 hover:bg-gray-200 dark:hover:bg-gray-700'
                          : 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-100 dark:hover:bg-emerald-500/20'
                      }`}
                    >
                      {publishing === routine.id ? '...' : routine.status === 'published' ? 'Unpublish' : 'Publish'}
                    </button>
                    <button
                      id={`delete-routine-${routine.id}`}
                      onClick={() => handleDelete(routine.id)}
                      disabled={deleting === routine.id}
                      className="rounded-xl bg-red-50 dark:bg-red-500/10 px-4 py-2 text-xs font-bold text-red-500 hover:bg-red-100 dark:hover:bg-red-500/20 transition disabled:opacity-50"
                    >
                      {deleting === routine.id ? '...' : 'Delete'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
