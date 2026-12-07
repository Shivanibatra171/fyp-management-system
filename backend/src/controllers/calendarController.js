const mongoose = require('mongoose');
const { CalendarEvent } = require('../models');

const VALID_TYPES = ['Defense', 'Hearing', 'Deadline', 'Evaluation', 'Meeting', 'Milestone', 'Other'];
const VALID_AUDIENCES = ['all', 'students', 'supervisors', 'admin'];

const DEFAULT_ACADEMIC_EVENTS = [
  {
    title: 'Midterm Defense Phase 1',
    date: '2026-11-25',
    time: '10:00 AM',
    location: 'CS Lab 4',
    type: 'Defense',
    audience: 'all',
    description: 'Midterm evaluation presentations for registered FYP groups.',
  },
  {
    title: 'Proposal Hearing for Batch 2023',
    date: '2026-12-02',
    time: '02:00 PM',
    location: 'Auditorium',
    type: 'Hearing',
    audience: 'all',
    description: 'Formal FYP proposal defense and scope approval session.',
  },
  {
    title: 'Code Repository & Report Submission',
    date: '2026-12-15',
    time: '11:59 PM',
    location: 'CampusCore Portal',
    type: 'Deadline',
    audience: 'all',
    description: 'Final deadline to upload source code archive and SRS/thesis deliverables.',
  },
  {
    title: 'Final External Jury Evaluation',
    date: '2026-12-22',
    time: '09:00 AM',
    location: 'Conference Hall',
    type: 'Evaluation',
    audience: 'all',
    description: 'External panel demonstration and final FYP grading.',
  },
];

// Lightweight one-time initialization marker so deleted events are never re-created
const ensureInitialCalendarSeeded = async () => {
  const db = mongoose.connection.db;
  if (!db) return;

  const metaCol = db.collection('app_metadata');
  const marker = await metaCol.findOne({ _id: 'calendar_seeded_v1' });
  if (marker) return;

  const existingCount = await CalendarEvent.countDocuments();
  if (existingCount === 0) {
    await CalendarEvent.insertMany(DEFAULT_ACADEMIC_EVENTS);
  }
  await metaCol.updateOne(
    { _id: 'calendar_seeded_v1' },
    { $set: { seededAt: new Date() } },
    { upsert: true }
  );
};

// @desc    Get academic calendar events visible to the current user role
// @route   GET /api/calendar
// @access  Authenticated (Student, Supervisor, Admin)
const getCalendarEvents = async (req, res, next) => {
  try {
    await ensureInitialCalendarSeeded();

    const { month } = req.query;
    const query = {};

    if (req.user?.role === 'student') {
      query.audience = { $in: ['all', 'students'] };
    } else if (req.user?.role === 'supervisor') {
      query.audience = { $in: ['all', 'supervisors'] };
    }

    if (month && /^\d{4}-\d{2}$/.test(month)) {
      query.date = { $regex: `^${month}-` };
    }

    const events = await CalendarEvent.find(query)
      .sort({ date: 1, time: 1, createdAt: 1 })
      .lean();

    res.status(200).json({
      success: true,
      count: events.length,
      events,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a calendar event (Admin only)
// @route   POST /api/admin/calendar
// @access  Admin only
const createCalendarEvent = async (req, res, next) => {
  try {
    const {
      title,
      date,
      time = '10:00 AM',
      location = 'CampusCore Portal',
      type = 'Deadline',
      audience = 'all',
      description = '',
    } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Event title is required.',
      });
    }

    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date.trim())) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid date in YYYY-MM-DD format.',
      });
    }

    const safeType = VALID_TYPES.includes(type) ? type : 'Deadline';
    const safeAudience = VALID_AUDIENCES.includes(audience) ? audience : 'all';

    const event = await CalendarEvent.create({
      title: title.trim(),
      date: date.trim(),
      time: (time || '10:00 AM').trim(),
      location: (location || 'CampusCore Portal').trim(),
      type: safeType,
      audience: safeAudience,
      description: (description || '').trim(),
      createdBy: req.user._id,
    });

    res.status(201).json({
      success: true,
      message: 'Calendar event scheduled successfully.',
      event,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update an existing calendar event (Admin only)
// @route   PUT /api/admin/calendar/:id
// @access  Admin only
const updateCalendarEvent = async (req, res, next) => {
  try {
    const event = await CalendarEvent.findById(req.params.id);
    if (!event) {
      return res.status(404).json({
        success: false,
        message: 'Calendar event not found.',
      });
    }

    const { title, date, time, location, type, audience, description } = req.body;

    if (title !== undefined) {
      if (!title.trim()) {
        return res.status(400).json({ success: false, message: 'Event title cannot be empty.' });
      }
      event.title = title.trim();
    }

    if (date !== undefined) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date.trim())) {
        return res.status(400).json({ success: false, message: 'Date must be in YYYY-MM-DD format.' });
      }
      event.date = date.trim();
    }

    if (time !== undefined) event.time = time.trim() || '10:00 AM';
    if (location !== undefined) event.location = location.trim() || 'CampusCore Portal';
    if (type !== undefined && VALID_TYPES.includes(type)) event.type = type;
    if (audience !== undefined && VALID_AUDIENCES.includes(audience)) event.audience = audience;
    if (description !== undefined) event.description = description.trim();

    await event.save();

    res.status(200).json({
      success: true,
      message: 'Calendar event updated successfully.',
      event,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a calendar event (Admin only)
// @route   DELETE /api/admin/calendar/:id
// @access  Admin only
const deleteCalendarEvent = async (req, res, next) => {
  try {
    const event = await CalendarEvent.findById(req.params.id);
    if (!event) {
      return res.status(404).json({
        success: false,
        message: 'Calendar event not found.',
      });
    }

    await event.deleteOne();

    res.status(200).json({
      success: true,
      message: `Calendar event '${event.title}' removed.`,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getCalendarEvents,
  createCalendarEvent,
  updateCalendarEvent,
  deleteCalendarEvent,
};
