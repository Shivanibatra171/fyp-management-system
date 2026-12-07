const mongoose = require('mongoose');

const CalendarEventSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Please provide an event title'],
      trim: true,
      maxlength: [160, 'Title cannot exceed 160 characters'],
    },
    // Canonical YYYY-MM-DD string to avoid cross-timezone date drift
    date: {
      type: String,
      required: [true, 'Please provide an event date (YYYY-MM-DD)'],
      trim: true,
      match: [/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format'],
    },
    time: {
      type: String,
      default: '10:00 AM',
      trim: true,
      maxlength: [40, 'Time cannot exceed 40 characters'],
    },
    location: {
      type: String,
      default: 'CampusCore Portal',
      trim: true,
      maxlength: [160, 'Location cannot exceed 160 characters'],
    },
    type: {
      type: String,
      enum: ['Defense', 'Hearing', 'Deadline', 'Evaluation', 'Meeting', 'Milestone', 'Other'],
      default: 'Deadline',
    },
    audience: {
      type: String,
      enum: ['all', 'students', 'supervisors', 'admin'],
      default: 'all',
    },
    description: {
      type: String,
      default: '',
      trim: true,
      maxlength: [600, 'Description cannot exceed 600 characters'],
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

CalendarEventSchema.index({ date: 1, time: 1 });
CalendarEventSchema.index({ audience: 1, date: 1 });

module.exports = mongoose.model('CalendarEvent', CalendarEventSchema);
