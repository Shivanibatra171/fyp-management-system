import React, { useState, useEffect, useMemo } from 'react';
import api, { getCachedData, swrGet } from '../services/api';
import { useToast } from '../context/ToastContext';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Plus,
  Clock,
  MapPin,
  Pencil,
  Trash2,
  X,
  Bell,
  Users,
  Loader2,
} from 'lucide-react';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const EVENT_TYPES = ['Defense', 'Hearing', 'Deadline', 'Evaluation', 'Meeting', 'Milestone', 'Other'];
const AUDIENCE_OPTIONS = [
  { value: 'all', label: 'All Portal Users' },
  { value: 'students', label: 'Students Only' },
  { value: 'supervisors', label: 'Supervisors Only' },
  { value: 'admin', label: 'Admin Only' },
];

const TYPE_STYLES = {
  Defense: 'bg-emerald-50 text-[#0B3F32] border-emerald-200',
  Hearing: 'bg-blue-50 text-blue-700 border-blue-200',
  Deadline: 'bg-rose-50 text-rose-700 border-rose-200',
  Evaluation: 'bg-purple-50 text-purple-700 border-purple-200',
  Meeting: 'bg-amber-50 text-amber-800 border-amber-200',
  Milestone: 'bg-teal-50 text-[#176B55] border-teal-200',
  Other: 'bg-slate-100 text-slate-700 border-slate-200',
};

const TYPE_DOTS = {
  Defense: 'bg-emerald-600',
  Hearing: 'bg-blue-600',
  Deadline: 'bg-rose-600',
  Evaluation: 'bg-purple-600',
  Meeting: 'bg-amber-500',
  Milestone: 'bg-teal-600',
  Other: 'bg-slate-500',
};

const pad2 = (n) => String(n).padStart(2, '0');

const toDateKey = (year, monthIndex, day) => `${year}-${pad2(monthIndex + 1)}-${pad2(day)}`;

const getTodayKey = () => {
  const now = new Date();
  return toDateKey(now.getFullYear(), now.getMonth(), now.getDate());
};

const formatReadableDate = (dateKey) => {
  if (!dateKey) return '';
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

const downloadIcsReminder = (ev) => {
  const compactDate = ev.date.replace(/-/g, '');
  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//CampusCore//FYP Academic Calendar//EN',
    'BEGIN:VEVENT',
    `UID:${ev._id || compactDate}-${Date.now()}@campuscore`,
    `DTSTART;VALUE=DATE:${compactDate}`,
    `SUMMARY:${ev.title}`,
    `LOCATION:${ev.location || 'CampusCore Portal'}`,
    `DESCRIPTION:${(ev.description || `${ev.type} at ${ev.time}`).replace(/\n/g, ' ')}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${ev.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};

const EMPTY_FORM = {
  title: '',
  date: getTodayKey(),
  time: '10:00 AM',
  location: 'CS Lab 4',
  type: 'Defense',
  audience: 'all',
  description: '',
};

const AcademicCalendar = ({
  canManage = false,
  title = 'FYP Academic Calendar',
  subtitle = 'Interactive schedule of defenses, proposal hearings, and thesis deadlines',
}) => {
  const { toast } = useToast();
  const todayKey = useMemo(() => getTodayKey(), []);

  const initialCached = getCachedData('/calendar');
  const [events, setEvents] = useState(() => initialCached?.events || []);
  const [loading, setLoading] = useState(!initialCached);

  // Month cursor (year + 0-based month)
  const [cursor, setCursor] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });
  const [selectedDate, setSelectedDate] = useState(todayKey);

  // Modal state for Admin create/edit
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const fetchEvents = async (force = false) => {
    await swrGet('/calendar', {
      force,
      ttlMs: 20000,
      onData: (resData) => {
        if (resData?.success) {
          setEvents(resData.events || []);
        }
        setLoading(false);
      },
      onError: () => {
        toast.error('Failed to load academic calendar events.');
        setLoading(false);
      },
    });
  };

  useEffect(() => {
    fetchEvents(false);
  }, []);

  // Group events by YYYY-MM-DD
  const eventsByDate = useMemo(() => {
    const map = new Map();
    for (const ev of events) {
      const list = map.get(ev.date) || [];
      list.push(ev);
      map.set(ev.date, list);
    }
    return map;
  }, [events]);

  // Build 6-week (or 5-week) calendar grid cells
  const calendarCells = useMemo(() => {
    const { year, month } = cursor;
    const firstDayOfWeek = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const prevMonthDays = new Date(year, month, 0).getDate();

    const cells = [];

    // Leading days from previous month
    const prevMonth = month === 0 ? 11 : month - 1;
    const prevYear = month === 0 ? year - 1 : year;
    for (let i = firstDayOfWeek - 1; i >= 0; i--) {
      const day = prevMonthDays - i;
      cells.push({
        day,
        dateKey: toDateKey(prevYear, prevMonth, day),
        inCurrentMonth: false,
      });
    }

    // Current month days
    for (let day = 1; day <= daysInMonth; day++) {
      cells.push({
        day,
        dateKey: toDateKey(year, month, day),
        inCurrentMonth: true,
      });
    }

    // Trailing days from next month to complete 35 or 42 cells
    const totalCells = cells.length <= 35 ? 35 : 42;
    const nextMonth = month === 11 ? 0 : month + 1;
    const nextYear = month === 11 ? year + 1 : year;
    let nextDay = 1;
    while (cells.length < totalCells) {
      cells.push({
        day: nextDay,
        dateKey: toDateKey(nextYear, nextMonth, nextDay),
        inCurrentMonth: false,
      });
      nextDay += 1;
    }

    return cells;
  }, [cursor]);

  const monthLabel = useMemo(() => {
    return new Date(cursor.year, cursor.month, 1).toLocaleDateString('en-US', {
      month: 'long',
      year: 'numeric',
    });
  }, [cursor]);

  const selectedDayEvents = useMemo(
    () => eventsByDate.get(selectedDate) || [],
    [eventsByDate, selectedDate]
  );

  const upcomingEvents = useMemo(() => {
    const future = events.filter((e) => e.date >= todayKey);
    return (future.length > 0 ? future : events).slice(0, 6);
  }, [events, todayKey]);

  const shiftMonth = (delta) => {
    setCursor((prev) => {
      const next = new Date(prev.year, prev.month + delta, 1);
      return { year: next.getFullYear(), month: next.getMonth() };
    });
  };

  const jumpToDate = (dateKey) => {
    if (!dateKey) return;
    const [y, m] = dateKey.split('-').map(Number);
    setCursor({ year: y, month: m - 1 });
    setSelectedDate(dateKey);
  };

  const openCreateModal = (prefillDate = selectedDate) => {
    setEditingEvent(null);
    setForm({
      ...EMPTY_FORM,
      date: prefillDate || todayKey,
    });
    setIsModalOpen(true);
  };

  const openEditModal = (ev) => {
    setEditingEvent(ev);
    setForm({
      title: ev.title || '',
      date: ev.date || todayKey,
      time: ev.time || '10:00 AM',
      location: ev.location || 'CampusCore Portal',
      type: ev.type || 'Deadline',
      audience: ev.audience || 'all',
      description: ev.description || '',
    });
    setIsModalOpen(true);
  };

  const handleSaveEvent = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.date) {
      toast.error('Please enter an event title and date.');
      return;
    }

    try {
      setSaving(true);
      if (editingEvent?._id) {
        const res = await api.put(`/admin/calendar/${editingEvent._id}`, form);
        if (res.data?.success) {
          toast.success('Calendar date updated successfully!');
        }
      } else {
        const res = await api.post('/admin/calendar', form);
        if (res.data?.success) {
          toast.success('New calendar event scheduled!');
        }
      }
      setIsModalOpen(false);
      jumpToDate(form.date);
      await fetchEvents(true);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save calendar event.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteEvent = async (ev) => {
    if (!ev?._id) return;
    try {
      setDeletingId(ev._id);
      const res = await api.delete(`/admin/calendar/${ev._id}`);
      if (res.data?.success) {
        toast.success('Calendar event deleted.');
        await fetchEvents(true);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not delete calendar event.');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="bg-white rounded-3xl p-5 sm:p-6 border border-gray-200 shadow-xs space-y-5 animate-in fade-in">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-gray-100">
        <div>
          <h2 className="text-lg sm:text-xl font-black text-gray-900 flex items-center gap-2">
            <CalendarIcon className="w-5 h-5 text-[#176B55]" />
            <span>{title}</span>
          </h2>
          <p className="text-xs text-gray-500 mt-0.5">{subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center bg-gray-50 border border-gray-200 rounded-xl p-1">
            <button
              type="button"
              onClick={() => shiftMonth(-1)}
              className="p-1.5 rounded-lg hover:bg-white text-gray-600 hover:text-gray-900 transition cursor-pointer"
              aria-label="Previous month"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-3 text-xs sm:text-sm font-black text-[#0B3F32] min-w-[125px] text-center">
              {monthLabel}
            </span>
            <button
              type="button"
              onClick={() => shiftMonth(1)}
              className="p-1.5 rounded-lg hover:bg-white text-gray-600 hover:text-gray-900 transition cursor-pointer"
              aria-label="Next month"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => jumpToDate(todayKey)}
            className="px-3 py-2 rounded-xl bg-white hover:bg-gray-50 border border-gray-200 text-xs font-bold text-gray-700 transition cursor-pointer"
          >
            Today
          </button>

          {canManage && (
            <button
              type="button"
              onClick={() => openCreateModal(selectedDate)}
              className="px-3.5 py-2 rounded-xl bg-[#0B3F32] hover:bg-[#176B55] text-white text-xs font-bold flex items-center gap-1.5 shadow-sm transition cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Schedule Date</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Split: Calendar Month Grid + Selected Date & Upcoming Panel */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* 7-Column Interactive Month Grid */}
        <div className="xl:col-span-8">
          <div className="border border-gray-200 rounded-2xl overflow-hidden bg-white">
            {/* Weekday Headers */}
            <div className="grid grid-cols-7 bg-gray-50 border-b border-gray-200">
              {WEEKDAYS.map((day) => (
                <div
                  key={day}
                  className="py-2.5 text-center text-[11px] font-extrabold uppercase tracking-wider text-gray-500"
                >
                  {day}
                </div>
              ))}
            </div>

            {/* Day Cells */}
            {loading && events.length === 0 ? (
              <div className="py-24 flex flex-col items-center justify-center text-gray-500">
                <Loader2 className="w-7 h-7 animate-spin text-[#176B55] mb-2" />
                <span className="text-xs font-semibold">Loading calendar schedule...</span>
              </div>
            ) : (
              <div className="grid grid-cols-7 divide-x divide-y divide-gray-100">
                {calendarCells.map((cell) => {
                  const dayEvents = eventsByDate.get(cell.dateKey) || [];
                  const isToday = cell.dateKey === todayKey;
                  const isSelected = cell.dateKey === selectedDate;

                  return (
                    <div
                      key={cell.dateKey}
                      onClick={() => {
                        setSelectedDate(cell.dateKey);
                        if (!cell.inCurrentMonth) {
                          const [y, m] = cell.dateKey.split('-').map(Number);
                          setCursor({ year: y, month: m - 1 });
                        }
                      }}
                      className={`group min-h-[86px] sm:min-h-[104px] p-1.5 sm:p-2 transition cursor-pointer flex flex-col justify-between relative ${
                        cell.inCurrentMonth ? 'bg-white hover:bg-emerald-50/30' : 'bg-gray-50/70 text-gray-400'
                      } ${isSelected ? 'ring-2 ring-inset ring-[#176B55] bg-emerald-50/40' : ''}`}
                    >
                      <div className="flex items-center justify-between">
                        <span
                          className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                            isToday
                              ? 'bg-[#0B3F32] text-white shadow-xs'
                              : isSelected
                              ? 'bg-[#176B55]/15 text-[#0B3F32]'
                              : cell.inCurrentMonth
                              ? 'text-gray-800'
                              : 'text-gray-400'
                          }`}
                        >
                          {cell.day}
                        </span>

                        {canManage && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedDate(cell.dateKey);
                              openCreateModal(cell.dateKey);
                            }}
                            title={`Add event on ${cell.dateKey}`}
                            className="opacity-0 group-hover:opacity-100 focus:opacity-100 w-5 h-5 rounded-md bg-emerald-100 hover:bg-[#0B3F32] text-[#0B3F32] hover:text-white flex items-center justify-center transition"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        )}
                      </div>

                      {/* Event pills on desktop + compact dots on mobile */}
                      <div className="mt-1 space-y-1 overflow-hidden">
                        {dayEvents.slice(0, 2).map((ev) => (
                          <div
                            key={ev._id}
                            className={`hidden sm:flex items-center gap-1 px-1.5 py-0.5 rounded-md border text-[10px] font-bold truncate ${
                              TYPE_STYLES[ev.type] || TYPE_STYLES.Other
                            }`}
                            title={`${ev.title} (${ev.time})`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                                TYPE_DOTS[ev.type] || TYPE_DOTS.Other
                              }`}
                            />
                            <span className="truncate">{ev.title}</span>
                          </div>
                        ))}

                        {dayEvents.length > 0 && (
                          <div className="flex sm:hidden items-center gap-1 flex-wrap pt-1">
                            {dayEvents.slice(0, 4).map((ev) => (
                              <span
                                key={ev._id}
                                className={`w-2 h-2 rounded-full ${
                                  TYPE_DOTS[ev.type] || TYPE_DOTS.Other
                                }`}
                              />
                            ))}
                          </div>
                        )}

                        {dayEvents.length > 2 && (
                          <div className="hidden sm:block text-[10px] font-bold text-[#176B55] px-1">
                            +{dayEvents.length - 2} more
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

        {/* Side Panel: Selected Day Details + Upcoming Schedule */}
        <div className="xl:col-span-4 space-y-4">
          {/* Selected Date Card */}
          <div className="rounded-2xl border border-gray-200 bg-gray-50/60 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-gray-200">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#176B55]">
                  Selected Date
                </div>
                <div className="text-sm font-black text-gray-900">
                  {formatReadableDate(selectedDate)}
                </div>
              </div>
              {canManage && (
                <button
                  type="button"
                  onClick={() => openCreateModal(selectedDate)}
                  className="px-2.5 py-1.5 rounded-xl bg-white hover:bg-emerald-50 border border-emerald-200 text-[#0B3F32] font-bold text-xs flex items-center gap-1 transition cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add</span>
                </button>
              )}
            </div>

            {selectedDayEvents.length > 0 ? (
              <div className="space-y-2.5">
                {selectedDayEvents.map((ev) => (
                  <div
                    key={ev._id}
                    className="p-3.5 rounded-xl bg-white border border-gray-200 shadow-2xs space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                          TYPE_STYLES[ev.type] || TYPE_STYLES.Other
                        }`}
                      >
                        {ev.type}
                      </span>
                      {canManage ? (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditModal(ev)}
                            className="p-1 rounded-lg text-gray-400 hover:text-[#0B3F32] hover:bg-emerald-50 transition cursor-pointer"
                            title="Edit event"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={deletingId === ev._id}
                            onClick={() => handleDeleteEvent(ev)}
                            className="p-1 rounded-lg text-gray-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer disabled:opacity-50"
                            title="Delete event"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            downloadIcsReminder(ev);
                            toast.success(`Calendar reminder downloaded for ${ev.title}`);
                          }}
                          className="p-1 rounded-lg text-gray-400 hover:text-[#0B3F32] hover:bg-emerald-50 transition cursor-pointer"
                          title="Download .ics calendar reminder"
                        >
                          <Bell className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    <h4 className="font-extrabold text-sm text-gray-900 leading-snug">
                      {ev.title}
                    </h4>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-gray-500 font-medium">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3 text-[#176B55]" />
                        {ev.time}
                      </span>
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-[#176B55]" />
                        {ev.location}
                      </span>
                      {canManage && ev.audience && (
                        <span className="flex items-center gap-1 capitalize">
                          <Users className="w-3 h-3 text-[#176B55]" />
                          {ev.audience}
                        </span>
                      )}
                    </div>

                    {ev.description && (
                      <p className="text-xs text-gray-600 leading-relaxed">{ev.description}</p>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-5 rounded-xl bg-white border border-dashed border-gray-200 text-center space-y-2">
                <p className="text-xs font-medium text-gray-500">
                  No events scheduled for this date.
                </p>
                {canManage && (
                  <button
                    type="button"
                    onClick={() => openCreateModal(selectedDate)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-[#0B3F32] text-xs font-bold transition cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Schedule on this date</span>
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Upcoming Events Quick Jump List */}
          <div className="rounded-2xl border border-gray-200 bg-white p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-black uppercase tracking-wider text-gray-700">
                Upcoming FYP Dates
              </h3>
              <span className="text-[11px] font-bold text-[#176B55]">
                {events.length} Total
              </span>
            </div>

            {upcomingEvents.length > 0 ? (
              <div className="space-y-2">
                {upcomingEvents.map((ev) => (
                  <button
                    key={ev._id}
                    type="button"
                    onClick={() => jumpToDate(ev.date)}
                    className={`w-full text-left p-2.5 rounded-xl border transition flex items-center justify-between gap-2 cursor-pointer ${
                      ev.date === selectedDate
                        ? 'border-[#176B55] bg-emerald-50/50'
                        : 'border-gray-100 hover:border-gray-200 hover:bg-gray-50'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-gray-900 truncate">{ev.title}</div>
                      <div className="text-[11px] text-gray-500">
                        {formatReadableDate(ev.date)} • {ev.time}
                      </div>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold border shrink-0 ${
                        TYPE_STYLES[ev.type] || TYPE_STYLES.Other
                      }`}
                    >
                      {ev.type}
                    </span>
                  </button>
                ))}
              </div>
            ) : (
              <p className="text-xs text-gray-500">No upcoming dates scheduled yet.</p>
            )}
          </div>
        </div>
      </div>

      {/* Admin Schedule / Edit Modal */}
      {canManage && isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-gray-200 shadow-2xl w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between px-6 py-4 bg-[#0B3F32] text-white">
              <div>
                <h3 className="text-base font-black">
                  {editingEvent ? 'Edit Academic Calendar Event' : 'Schedule Academic Calendar Date'}
                </h3>
                <p className="text-[11px] text-emerald-100/80">
                  Visible immediately across Admin, Supervisor, and Student calendars
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-white/10 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEvent} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Event / Milestone Title *
                </label>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="e.g., Midterm Defense Phase 2"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 focus:border-[#176B55] focus:ring-2 focus:ring-[#176B55]/20 text-sm outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={form.date}
                    onChange={(e) => setForm({ ...form, date: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 focus:border-[#176B55] focus:ring-2 focus:ring-[#176B55]/20 text-sm outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Time
                  </label>
                  <input
                    type="text"
                    value={form.time}
                    onChange={(e) => setForm({ ...form, time: e.target.value })}
                    placeholder="e.g., 10:00 AM"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 focus:border-[#176B55] focus:ring-2 focus:ring-[#176B55]/20 text-sm outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Category
                  </label>
                  <select
                    value={form.type}
                    onChange={(e) => setForm({ ...form, type: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 focus:border-[#176B55] focus:ring-2 focus:ring-[#176B55]/20 text-sm outline-none bg-white"
                  >
                    {EVENT_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Visible To
                  </label>
                  <select
                    value={form.audience}
                    onChange={(e) => setForm({ ...form, audience: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 focus:border-[#176B55] focus:ring-2 focus:ring-[#176B55]/20 text-sm outline-none bg-white"
                  >
                    {AUDIENCE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Location / Venue
                </label>
                <input
                  type="text"
                  value={form.location}
                  onChange={(e) => setForm({ ...form, location: e.target.value })}
                  placeholder="e.g., CS Lab 4, Auditorium, or CampusCore Portal"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 focus:border-[#176B55] focus:ring-2 focus:ring-[#176B55]/20 text-sm outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Description / Notes (Optional)
                </label>
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Instructions for students and faculty panels..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 focus:border-[#176B55] focus:ring-2 focus:ring-[#176B55]/20 text-sm outline-none resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-gray-200 text-xs font-bold text-gray-600 hover:bg-gray-50 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2.5 rounded-xl bg-[#0B3F32] hover:bg-[#176B55] text-white text-xs font-bold flex items-center gap-2 transition disabled:opacity-60 cursor-pointer"
                >
                  {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{editingEvent ? 'Save Changes' : 'Schedule Event'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AcademicCalendar;
