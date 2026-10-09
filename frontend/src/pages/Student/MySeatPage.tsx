import { useEffect, useState } from 'react';
import { routineService, type MySeatRoutine } from '../../services/routine.service';

export default function MySeatPage() {
  const [allocations, setAllocations] = useState<MySeatRoutine[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetch = async () => {
      try {
        const data = await routineService.getMyRoutines();
        setAllocations(data);
      } catch {
        setError('Failed to load your exam routine. Please try again later.');
      } finally {
        setLoading(false);
      }
    };
    fetch();
  }, []);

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

  const isUpcoming = (dateStr: string) => new Date(dateStr) >= new Date();

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 p-6">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">My Exam Seat</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            Your room and seat assignments for upcoming exams
          </p>
        </div>

        {error && (
          <div className="mb-6 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 px-4 py-4 text-sm text-red-600 dark:text-red-400">
            {error}
          </div>
        )}

        {allocations.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 text-gray-400">
            <div className="w-20 h-20 rounded-2xl bg-gray-100 dark:bg-gray-800 flex items-center justify-center mb-5">
              <svg className="w-10 h-10 opacity-40" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            </div>
            <p className="font-semibold text-lg">No seat assignments yet</p>
            <p className="text-sm mt-1 text-center max-w-xs">
              Your teacher hasn't published an exam routine yet. Check back later.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {allocations.map(alloc => {
              const routine = alloc.routine;
              const roomAlloc = alloc.room_allocation;
              const upcoming = isUpcoming(routine.exam_date);

              return (
                <div
                  key={alloc.id}
                  className={`relative overflow-hidden rounded-2xl border shadow-sm transition-all ${
                    upcoming
                      ? 'border-brand-200 dark:border-brand-800 bg-white dark:bg-gray-900'
                      : 'border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-gray-900/60'
                  }`}
                >
                  {/* Accent stripe */}
                  <div className={`absolute left-0 top-0 bottom-0 w-1 ${upcoming ? 'bg-brand-500' : 'bg-gray-300 dark:bg-gray-700'}`} />

                  <div className="pl-6 pr-5 py-5">
                    {/* Top: exam info */}
                    <div className="flex items-start justify-between gap-4 mb-4">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          {upcoming ? (
                            <span className="inline-flex items-center rounded-lg bg-brand-50 dark:bg-brand-500/10 px-2.5 py-0.5 text-xs font-bold text-brand-600 dark:text-brand-400 animate-pulse">
                              Upcoming
                            </span>
                          ) : (
                            <span className="inline-flex items-center rounded-lg bg-gray-100 dark:bg-gray-800 px-2.5 py-0.5 text-xs font-bold text-gray-400">
                              Past
                            </span>
                          )}
                          {routine.exam?.type && (
                            <span className="inline-flex items-center rounded-lg bg-violet-50 dark:bg-violet-500/10 px-2.5 py-0.5 text-xs font-semibold text-violet-600 dark:text-violet-400 capitalize">
                              {routine.exam.type}
                            </span>
                          )}
                        </div>
                        <h3 className="text-base font-bold text-gray-900 dark:text-white">{routine.title}</h3>
                        {routine.exam?.course && (
                          <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
                            {routine.exam.course.code} — {routine.exam.course.name}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* ROOM HIGHLIGHT — the key piece of info */}
                    <div className={`rounded-2xl p-5 mb-4 flex items-center gap-5 ${
                      upcoming
                        ? 'bg-gradient-to-r from-brand-500 to-brand-600 text-white shadow-lg shadow-brand-500/30'
                        : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300'
                    }`}>
                      <div className={`w-16 h-16 rounded-2xl flex items-center justify-center flex-shrink-0 ${
                        upcoming ? 'bg-white/20' : 'bg-white dark:bg-gray-700'
                      }`}>
                        <svg
                          className={`w-8 h-8 ${upcoming ? 'text-white' : 'text-gray-400'}`}
                          fill="none" stroke="currentColor" viewBox="0 0 24 24"
                        >
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                        </svg>
                      </div>
                      <div>
                        <div className={`text-xs font-bold uppercase tracking-widest mb-1 ${upcoming ? 'text-white/70' : 'text-gray-400'}`}>
                          Report to
                        </div>
                        <div className={`text-3xl font-black tracking-tight ${upcoming ? 'text-white' : 'text-gray-700 dark:text-gray-200'}`}>
                          Room {roomAlloc?.room?.room_number ?? '—'}
                        </div>
                        {roomAlloc?.room?.building && (
                          <div className={`text-sm mt-0.5 ${upcoming ? 'text-white/80' : 'text-gray-500'}`}>
                            {roomAlloc.room.building}
                          </div>
                        )}
                        {alloc.seat_number && (
                          <div className={`text-sm font-semibold mt-1 ${upcoming ? 'text-white/90' : 'text-gray-600 dark:text-gray-300'}`}>
                            Seat No. <span className="font-black">{alloc.seat_number}</span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Schedule details */}
                    <div className="grid grid-cols-2 gap-3">
                      <div className="bg-gray-50 dark:bg-gray-800/50 rounded-xl p-3">
                        <div className="text-xs text-gray-400 font-semibold uppercase tracking-wider mb-1">📅 Date</div>
                        <div className="text-sm font-semibold text-gray-800 dark:text-white">{formatDate(routine.exam_date)}</div>
                      </div>
                      <div className="bg-gray-50 dark:bg-gray-800/50 rounded-xl p-3">
                        <div className="text-xs text-gray-400 font-semibold uppercase tracking-wider mb-1">🕐 Time</div>
                        <div className="text-sm font-semibold text-gray-800 dark:text-white">
                          {formatTime(routine.start_time)} – {formatTime(routine.end_time)}
                        </div>
                      </div>
                    </div>

                    {routine.instructions && (
                      <div className="mt-3 p-3 rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200/50 dark:border-amber-800/50 text-sm text-amber-700 dark:text-amber-300">
                        <strong>Note:</strong> {routine.instructions}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
