import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { roomService, type ExamRoom } from '../../services/room.service';
import { routineService, type CreateRoutinePayload, type RoomAllocation } from '../../services/routine.service';
import api from '../../services/api';

interface ExamOption {
  id: number;
  title: string;
  type: string;
  course?: { name: string; code: string };
}

interface RoomEntry extends RoomAllocation {
  _key: number; // local react key
  room?: ExamRoom;
}

export default function RoutineCreatePage() {
  const navigate = useNavigate();
  const [exams, setExams] = useState<ExamOption[]>([]);
  const [rooms, setRooms] = useState<ExamRoom[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    exam_id: '',
    title: '',
    exam_date: '',
    start_time: '',
    end_time: '',
    venue_building: '',
    instructions: '',
  });

  const [roomEntries, setRoomEntries] = useState<RoomEntry[]>([]);
  const [keyCounter, setKeyCounter] = useState(0);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [examsRes, roomsData] = await Promise.all([
          api.get('/exams'),
          roomService.getAll(),
        ]);
        setExams(examsRes.data);
        setRooms(roomsData);
      } catch {
        setError('Failed to load data.');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const addRoom = () => {
    const key = keyCounter + 1;
    setKeyCounter(key);
    setRoomEntries(prev => [...prev, { _key: key, room_id: 0, capacity_used: 30 }]);
  };

  const removeRoom = (key: number) => {
    setRoomEntries(prev => prev.filter(r => r._key !== key));
  };

  const updateRoom = (key: number, field: keyof RoomAllocation, value: number) => {
    setRoomEntries(prev =>
      prev.map(r => {
        if (r._key !== key) return r;
        const updated = { ...r, [field]: value };
        if (field === 'room_id') {
          updated.room = rooms.find(rm => rm.id === value);
          // default capacity to room's capacity
          if (updated.room) updated.capacity_used = updated.room.capacity;
        }
        return updated;
      })
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!form.exam_id || !form.title || !form.exam_date || !form.start_time || !form.end_time) {
      setError('Please fill in all required fields.');
      return;
    }
    if (roomEntries.length === 0) {
      setError('Please add at least one room.');
      return;
    }
    if (roomEntries.some(r => !r.room_id)) {
      setError('Please select a room for each entry.');
      return;
    }

    // Check duplicate rooms
    const roomIds = roomEntries.map(r => r.room_id);
    if (new Set(roomIds).size !== roomIds.length) {
      setError('Duplicate rooms detected. Please select unique rooms.');
      return;
    }

    const payload: CreateRoutinePayload = {
      exam_id: Number(form.exam_id),
      title: form.title,
      exam_date: form.exam_date,
      start_time: form.start_time,
      end_time: form.end_time,
      venue_building: form.venue_building || undefined,
      instructions: form.instructions || undefined,
      rooms: roomEntries.map(r => ({ room_id: r.room_id, capacity_used: r.capacity_used })),
    };

    setSaving(true);
    try {
      const routine = await routineService.create(payload);
      navigate(`/teacher/routines/${routine.id}`);
    } catch (e: any) {
      const msg = e?.response?.data?.message || Object.values(e?.response?.data?.errors || {}).flat().join(' ') || 'Failed to create routine.';
      setError(msg);
    } finally {
      setSaving(false);
    }
  };

  const totalCapacity = roomEntries.reduce((s, r) => s + (r.capacity_used || 0), 0);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 p-6">
      <div className="max-w-3xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <button
            onClick={() => navigate('/teacher/routines')}
            className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-brand-500 transition mb-4"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            Back to Routines
          </button>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Create Exam Routine</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            Schedule an exam and allocate rooms with student capacity
          </p>
        </div>

        {error && (
          <div className="mb-6 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 px-4 py-3 text-sm text-red-600 dark:text-red-400">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Basic Info */}
          <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 p-6 shadow-sm">
            <h2 className="text-sm font-bold uppercase tracking-wider text-gray-400 mb-5">Routine Details</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1.5">Select Exam *</label>
                <select
                  id="routine-exam-select"
                  className="w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 px-4 py-2.5 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
                  value={form.exam_id}
                  onChange={e => setForm({ ...form, exam_id: e.target.value })}
                >
                  <option value="">— Select exam —</option>
                  {exams.map(exam => (
                    <option key={exam.id} value={exam.id}>
                      {exam.title} ({exam.type}) {exam.course ? `• ${exam.course.code}` : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1.5">Routine Title *</label>
                <input
                  id="routine-title-input"
                  className="w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 px-4 py-2.5 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
                  placeholder="e.g. DS Mid-Term Exam Routine"
                  value={form.title}
                  onChange={e => setForm({ ...form, title: e.target.value })}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1.5">Exam Date *</label>
                  <input
                    id="routine-date-input"
                    type="date"
                    className="w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 px-4 py-2.5 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
                    value={form.exam_date}
                    onChange={e => setForm({ ...form, exam_date: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1.5">Start Time *</label>
                  <input
                    id="routine-start-time"
                    type="time"
                    className="w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 px-4 py-2.5 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
                    value={form.start_time}
                    onChange={e => setForm({ ...form, start_time: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1.5">End Time *</label>
                  <input
                    id="routine-end-time"
                    type="time"
                    className="w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 px-4 py-2.5 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
                    value={form.end_time}
                    onChange={e => setForm({ ...form, end_time: e.target.value })}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1.5">Venue / Building</label>
                <input
                  id="routine-venue-input"
                  className="w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 px-4 py-2.5 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
                  placeholder="e.g. Academic Building"
                  value={form.venue_building}
                  onChange={e => setForm({ ...form, venue_building: e.target.value })}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1.5">Instructions</label>
                <textarea
                  id="routine-instructions"
                  rows={3}
                  className="w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 px-4 py-2.5 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500 resize-none"
                  placeholder="Special instructions for students..."
                  value={form.instructions}
                  onChange={e => setForm({ ...form, instructions: e.target.value })}
                />
              </div>
            </div>
          </div>

          {/* Room Allocation */}
          <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 p-6 shadow-sm">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h2 className="text-sm font-bold uppercase tracking-wider text-gray-400">Room Allocation</h2>
                {totalCapacity > 0 && (
                  <p className="text-xs text-gray-500 mt-0.5">Total capacity: <span className="font-bold text-brand-500">{totalCapacity} students</span></p>
                )}
              </div>
              {rooms.length > 0 && (
                <button
                  type="button"
                  id="add-room-entry-btn"
                  onClick={addRoom}
                  className="flex items-center gap-1.5 rounded-xl bg-brand-50 dark:bg-brand-500/10 px-4 py-2 text-xs font-bold text-brand-500 hover:bg-brand-100 dark:hover:bg-brand-500/20 transition"
                >
                  <span className="text-base leading-none">+</span> Add Room
                </button>
              )}
            </div>

            {rooms.length === 0 && (
              <div className="rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 px-4 py-3 text-sm text-amber-600 dark:text-amber-400">
                ⚠️ No rooms available. Ask your admin to add exam rooms first.
              </div>
            )}

            {roomEntries.length === 0 && rooms.length > 0 && (
              <div className="flex flex-col items-center justify-center py-10 text-gray-300 dark:text-gray-600">
                <svg className="w-12 h-12 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                </svg>
                <p className="text-sm font-medium">No rooms added yet</p>
                <p className="text-xs mt-1">Click "Add Room" to allocate rooms</p>
              </div>
            )}

            <div className="space-y-3">
              {roomEntries.map((entry, idx) => (
                <div key={entry._key} className="flex items-start gap-3 p-4 rounded-xl bg-gray-50 dark:bg-gray-800/50 border border-gray-100 dark:border-gray-700">
                  <div className="flex-shrink-0 w-7 h-7 rounded-lg bg-brand-500/10 text-brand-500 flex items-center justify-center text-xs font-bold mt-0.5">
                    {idx + 1}
                  </div>
                  <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs text-gray-400 mb-1">Room</label>
                      <select
                        id={`room-select-${entry._key}`}
                        className="w-full rounded-lg border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-900 px-3 py-2 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
                        value={entry.room_id || ''}
                        onChange={e => updateRoom(entry._key, 'room_id', Number(e.target.value))}
                      >
                        <option value="">— Select room —</option>
                        {rooms.map(r => (
                          <option key={r.id} value={r.id}>
                            Room {r.room_number}{r.building ? ` • ${r.building}` : ''} (max {r.capacity})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs text-gray-400 mb-1">
                        Students to seat
                        {entry.room && <span className="ml-1 text-gray-300">(max {entry.room.capacity})</span>}
                      </label>
                      <input
                        id={`room-capacity-${entry._key}`}
                        type="number"
                        min={1}
                        max={entry.room?.capacity ?? 500}
                        className="w-full rounded-lg border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-900 px-3 py-2 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
                        value={entry.capacity_used}
                        onChange={e => updateRoom(entry._key, 'capacity_used', Number(e.target.value))}
                      />
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeRoom(entry._key)}
                    className="flex-shrink-0 w-7 h-7 rounded-lg text-gray-300 hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 flex items-center justify-center transition mt-0.5"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => navigate('/teacher/routines')}
              className="flex-1 rounded-xl border border-gray-200 dark:border-gray-700 py-3 text-sm font-semibold text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition"
            >
              Cancel
            </button>
            <button
              id="create-routine-submit-btn"
              type="submit"
              disabled={saving}
              className="flex-1 rounded-xl bg-brand-500 py-3 text-sm font-semibold text-white hover:bg-brand-600 transition shadow-lg shadow-brand-500/30 disabled:opacity-60"
            >
              {saving ? (
                <span className="flex items-center justify-center gap-2">
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Creating & Allocating...
                </span>
              ) : (
                '✓ Create Routine & Auto-Allocate Students'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
