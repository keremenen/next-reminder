import { Schema, model, models, Document } from 'mongoose';

/**
 * TypeScript type for Event document
 * Intersects with Document to include Mongoose document properties
 */
export type IEvent = Document & {
  title: string;
  slug: string;
  description: string;
  overview: string;
  image: string;
  venue: string;
  location: string;
  date: string; // ISO 8601 date format (YYYY-MM-DD)
  time: string; // 24-hour format (HH:MM)
  mode: string;
  audience: string;
  agenda: string[];
  organizer: string;
  tags: string[];
  createdAt: Date;
  updatedAt: Date;
};

/**
 * Mongoose schema for Event with validation and auto-generated fields
 */
const eventSchema = new Schema<IEvent>(
  {
    title: {
      type: String,
      required: [true, 'Event title is required'],
      trim: true,
    },
    slug: {
      type: String,
      unique: true,
      lowercase: true,
      trim: true,
    },
    description: {
      type: String,
      required: [true, 'Event description is required'],
      trim: true,
    },
    overview: {
      type: String,
      required: [true, 'Event overview is required'],
      trim: true,
    },
    image: {
      type: String,
      required: [true, 'Event image is required'],
      trim: true,
    },
    venue: {
      type: String,
      required: [true, 'Event venue is required'],
      trim: true,
    },
    location: {
      type: String,
      required: [true, 'Event location is required'],
      trim: true,
    },
    date: {
      type: String,
      required: [true, 'Event date is required'],
    },
    time: {
      type: String,
      required: [true, 'Event time is required'],
    },
    mode: {
      type: String,
      required: [true, 'Event mode is required'],
      enum: ['online', 'offline', 'hybrid'],
      lowercase: true,
    },
    audience: {
      type: String,
      required: [true, 'Event audience is required'],
      trim: true,
    },
    agenda: {
      type: [String],
      required: [true, 'Event agenda is required'],
      validate: {
        validator: (v: string[]) => Array.isArray(v) && v.length > 0,
        message: 'Agenda must contain at least one item',
      },
    },
    organizer: {
      type: String,
      required: [true, 'Event organizer is required'],
      trim: true,
    },
    tags: {
      type: [String],
      required: [true, 'Event tags are required'],
      validate: {
        validator: (v: string[]) => Array.isArray(v) && v.length > 0,
        message: 'Tags must contain at least one item',
      },
    },
  },
  {
    timestamps: true, // Automatically manage createdAt and updatedAt
  }
);

/**
 * Pre-save hook to generate slug, validate and normalize date/time
 */
eventSchema.pre('save', function (next) {
  const event = this as IEvent;

  // Generate slug from title only if title has changed or slug doesn't exist
  if (event.isModified('title') || !event.slug) {
    event.slug = event.title
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, '') // Remove special characters
      .replace(/\s+/g, '-') // Replace spaces with hyphens
      .replace(/-+/g, '-') // Replace multiple hyphens with single hyphen
      .replace(/^-+|-+$/g, ''); // Remove leading/trailing hyphens
  }

  // Validate and normalize date to ISO 8601 format (YYYY-MM-DD)
  if (event.isModified('date')) {
    const dateObj = new Date(event.date);

    if (isNaN(dateObj.getTime())) {
      return next(new Error('Invalid date format. Expected valid date string.'));
    }

    // Convert to ISO format and extract date portion (YYYY-MM-DD)
    event.date = dateObj.toISOString().split('T')[0];
  }

  // Validate and normalize time to 24-hour format (HH:MM)
  if (event.isModified('time')) {
    const timeRegex = /^([0-1]?[0-9]|2[0-3]):([0-5][0-9])$/;

    // Check if time already matches 24-hour format
    if (!timeRegex.test(event.time)) {
      // Try to parse as Date and extract time
      const timeObj = new Date(`1970-01-01T${event.time}`);

      if (isNaN(timeObj.getTime())) {
        return next(new Error('Invalid time format. Expected HH:MM in 24-hour format.'));
      }

      // Format to HH:MM
      event.time = timeObj.toTimeString().slice(0, 5);
    }
  }

  next();
});

// Create unique index on slug for fast lookups and uniqueness constraint
eventSchema.index({ slug: 1 }, { unique: true });

// Additional indexes for common queries
eventSchema.index({ date: 1 });
eventSchema.index({ tags: 1 });

/**
 * Export Event model
 * Uses models cache to prevent model recompilation during hot reloads
 */
const Event = models.Event || model<IEvent>('Event', eventSchema);

export default Event;