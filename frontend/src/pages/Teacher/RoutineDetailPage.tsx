import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { routineService, type ExamRoutine } from '../../services/routine.service';

export default function RoutineDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [routine, setRoutine] = useState<ExamRoutine | null>(null);
  const [loading, setLoading] = useState(true);
  const [allocating, setAllocating] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [expandedRooms, setExpandedRooms] = useState<Set<number>>(new Set());

  const fetchRoutine = async () => {
    try {
      const data = await routineService.getSeatChart(Number(id));
      setRoutine(data);
      // Expand all rooms by default
      if (data.room_allocations) {
        setExpandedRooms(new Set(data.room_allocations.map(ra => ra.id)));
      }
    } catch {
      setError('Failed to load routine.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchRoutine(); }, [id]);

  const handleAutoAllocate = async () => {
    if (!routine) return;
    if (!confirm('Re-run auto allocation? This will override existing seat assignments.')) return;
    setAllocating(true);
    setSuccessMsg('');
    setError('');
    try {
      const result = await routineService.autoAllocate(routine.id);
      setSuccessMsg(result.message);
      fetchRoutine();
    } catch {
      setError('Auto allocation failed.');
    } finally {
      setAllocating(false);
    }
  };

  const handleTogglePublish = async () => {
    if (!routine) return;
    setPublishing(true);
    try {
      if (routine.status === 'published') {
        await routineService.unpublish(routine.id);
      } else {
        await routineService.publish(routine.id);
      }
      fetchRoutine();
    } catch {
      setError('Failed to update status.');
    } finally {
      setPublishing(false);
    }
  };

  const toggleRoom = (raId: number) => {
    setExpandedRooms(prev => {
      const next = new Set(prev);
      if (next.has(raId)) next.delete(raId);
      else next.add(raId);
      return next;
    });
  };

  const handlePrint = () => window.print();

  const formatDate = (dateStr: string) =>
    new Date(dateStr).toLocaleDateString('en-US', {
      weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
    });

  const formatTime = (timeStr: string) => {
    const [h, m] = timeStr.split(':');
    const d = new Date();
    d.setHours(Number(h), Number(m));
    return d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  };

  const totalAllocated = routine?.room_allocations?.reduce(
    (sum, ra) => sum + (ra.seat_allocations?.length ?? 0), 0
  ) ?? 0;

  const totalCapacity = routine?.room_allocations?.reduce(
    (sum, ra) => sum + ra.capacity_used, 0
  ) ?? 0;

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!routine) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen text-gray-400">
        <p className="text-lg font-semibold">Routine not found</p>
        <button onClick={() => navigate('/teacher/routines')} className="mt-4 text-brand-500 hover:underline text-sm">
          ← Back to Routines
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 p-6">
      <div className="max-w-4xl mx-auto">
        {/* Back */}
        <button
          onClick={() => navigate('/teacher/routines')}
          className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-brand-500 transition mb-6"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          Back to Routines
        </button>

        {/* Messages */}
        {error && (
          <div className="mb-4 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 px-4 py-3 text-sm text-red-600 dark:text-red-400">
            {error}
          </div>
        )}
        {successMsg && (
          <div className="mb-4 rounded-xl bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 px-4 py-3 text-sm text-emerald-600 dark:text-emerald-400">
            ✓ {successMsg}
          </div>
        )}

        {/* Header Card */}
        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm p-6 mb-6 print:shadow-none">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 mb-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className={`inline-flex items-center rounded-lg px-2.5 py-0.5 text-xs font-semibold ${
                  routine.status === 'published'
                    ? 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                    : 'bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400'
                }`}>
                  {routine.status === 'published' ? '● Published' : '○ Draft'}
                </span>
              </div>
              <h1 className="text-xl font-bold text-gray-900 dark:text-white">{routine.title}</h1>
              {routine.exam?.course && (
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
                  {routine.exam.course.code} — {routine.exam.course.name}
                  {routine.exam.course.department && ` • ${routine.exam.course.department.name}`}
                </p>
              )}
            </div>

            {/* Action buttons — hidden on print */}
            <div className="flex gap-2 print:hidden">
              <button
                id="auto-allocate-btn"
                onClick={handleAutoAllocate}
                disabled={allocating}
                className="rounded-xl bg-violet-50 dark:bg-violet-500/10 px-4 py-2 text-xs font-bold text-violet-600 dark:text-violet-400 hover:bg-violet-100 dark:hover:bg-violet-500/20 transition disabled:opacity-50"
              >
                {allocating ? 'Allocating...' : '⟳ Re-Allocate'}
              </button>
              <button
                id="publish-routine-detail-btn"
                onClick={handleTogglePublish}
                disabled={publishing}
                className={`rounded-xl px-4 py-2 text-xs font-bold transition disabled:opacity-50 ${
                  routine.status === 'published'
                    ? 'bg-gray-100 dark:bg-gray-800 text-gray-500 hover:bg-gray-200 dark:hover:bg-gray-700'
                    : 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-100 dark:hover:bg-emerald-500/20'
                }`}
              >
                {publishing ? '...' : routine.status === 'published' ? 'Unpublish' : 'Publish'}
              </button>
              <button
                id="print-seat-chart-btn"
                onClick={handlePrint}
                className="rounded-xl bg-brand-50 dark:bg-brand-500/10 px-4 py-2 text-xs font-bold text-brand-500 hover:bg-brand-100 dark:hover:bg-brand-500/20 transition"
              >
                🖨 Print
              </button>
            </div>
          </div>

          {/* Schedule Details */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-4">
            {[
              { label: 'Date', value: formatDate(routine.exam_date), icon: '📅' },
              { label: 'Time', value: `${formatTime(routine.start_time)} – ${formatTime(routine.end_time)}`, icon: '🕐' },
              { label: 'Venue', value: routine.venue_building || 'Not specified', icon: '🏛' },
              { label: 'Students Allocated', value: `${totalAllocated} / ${totalCapacity}`, icon: '👥' },
            ].map(item => (
              <div key={item.label} className="bg-gray-50 dark:bg-gray-800/50 rounded-xl p-3">
                <div className="text-lg mb-1">{item.icon}</div>
                <div className="text-xs text-gray-400 uppercase tracking-wider font-semibold">{item.label}</div>
                <div className="text-sm font-semibold text-gray-800 dark:text-white mt-0.5">{item.value}</div>
              </div>
            ))}
          </div>

          {routine.instructions && (
            <div className="mt-4 p-3 rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200/50 dark:border-amber-800/50 text-sm text-amber-700 dark:text-amber-300">
              <strong>Instructions:</strong> {routine.instructions}
            </div>
          )}
        </div>

        {/* Seat Chart per Room */}
        <h2 className="text-sm font-bold uppercase tracking-wider text-gray-400 mb-4">Room-wise Seat Chart</h2>

        {(!routine.room_allocations || routine.room_allocations.length === 0) ? (
          <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 p-10 text-center text-gray-400">
            <p>No rooms allocated to this routine.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {routine.room_allocations.map((ra, idx) => {
              const isExpanded = expandedRooms.has(ra.id);
              const allocated = ra.seat_allocations?.length ?? 0;
              const fillPct = Math.round((allocated / ra.capacity_used) * 100);

              return (
                <div key={ra.id} className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm overflow-hidden">
                  {/* Room Header */}
                  <button
                    id={`toggle-room-${ra.id}`}
                    onClick={() => toggleRoom(ra.id)}
                    className="w-full flex items-center justify-between p-5 text-left hover:bg-gray-50 dark:hover:bg-gray-800/40 transition print:cursor-default"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-brand-500 text-white flex items-center justify-center font-bold text-sm">
                        {idx + 1}
                      </div>
                      <div>
                        <div className="font-bold text-gray-900 dark:text-white">
                          Room {ra.room?.room_number}
                          {ra.room?.building && <span className="font-normal text-gray-400 ml-2">• {ra.room.building}</span>}
                        </div>
                        <div className="flex items-center gap-3 mt-0.5">
                          <span className="text-xs text-gray-500">{allocated} / {ra.capacity_used} students</span>
                          {/* Fill bar */}
                          <div className="w-24 h-1.5 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all ${fillPct >= 90 ? 'bg-red-400' : fillPct >= 60 ? 'bg-amber-400' : 'bg-emerald-400'}`}
                              style={{ width: `${fillPct}%` }}
                            />
                          </div>
                          <span className="text-xs text-gray-400">{fillPct}%</span>
                        </div>
                      </div>
                    </div>
                    <svg
                      className={`w-5 h-5 text-gray-400 transition-transform print:hidden ${isExpanded ? 'rotate-180' : ''}`}
                      fill="none" stroke="currentColor" viewBox="0 0 24 24"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </button>

                  {/* Student Table */}
                  {(isExpanded) && (
                    <div className="border-t border-gray-100 dark:border-gray-800">
                      {!ra.seat_allocations || ra.seat_allocations.length === 0 ? (
                        <div className="px-6 py-6 text-center text-sm text-gray-400">
                          No students allocated to this room
                        </div>
                      ) : (
                        <div className="overflow-x-auto">
                          <table className="w-full text-sm">
                            <thead>
                              <tr className="bg-gray-50/70 dark:bg-gray-800/50">
                                <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-400 w-12">#</th>
                                <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-400">Seat</th>
                                <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-400">Student ID</th>
                                <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-400">Name</th>
                                <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-400">Batch</th>
                                <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-400">Semester</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-50 dark:divide-gray-800">
                              {ra.seat_allocations.map((sa, sIdx) => (
                                <tr key={sa.id} className="hover:bg-gray-50/60 dark:hover:bg-gray-800/30 transition-colors">
                                  <td className="px-5 py-3 text-gray-400 text-xs">{sIdx + 1}</td>
                                  <td className="px-5 py-3">
                                    <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-brand-50 dark:bg-brand-500/10 text-brand-600 dark:text-brand-400 text-xs font-bold">
                                      {sa.seat_number ?? '—'}
                                    </span>
                                  </td>
                                  <td className="px-5 py-3 font-mono font-semibold text-gray-700 dark:text-gray-200">
                                    {sa.student?.student_id}
                                  </td>
                                  <td className="px-5 py-3 font-medium text-gray-900 dark:text-white">
                                    {sa.student?.user?.name}
                                  </td>
                                  <td className="px-5 py-3 text-gray-500 dark:text-gray-400">{sa.student?.batch}</td>
                                  <td className="px-5 py-3 text-gray-500 dark:text-gray-400">{sa.student?.semester}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
