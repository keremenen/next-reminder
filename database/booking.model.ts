import { Schema, model, models, Document, Types } from 'mongoose';
import Event from './event.model';

/**
 * TypeScript type for Booking document
 * Intersects with Document to include Mongoose document properties
 */
export type IBooking = Document & {
  eventId: Types.ObjectId;
  email: string;
  createdAt: Date;
  updatedAt: Date;
};

/**
 * Mongoose schema for Booking with validation and reference checking
 */
const bookingSchema = new Schema<IBooking>(
  {
    eventId: {
      type: Schema.Types.ObjectId,
      ref: 'Event',
      required: [true, 'Event ID is required'],
      index: true, // Index for faster queries by eventId
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      trim: true,
      lowercase: true,
      validate: {
        validator: function (email: string): boolean {
          // RFC 5322 compliant email regex (simplified version)
          const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
          return emailRegex.test(email);
        },
        message: 'Please provide a valid email address',
      },
    },
  },
  {
    timestamps: true, // Automatically manage createdAt and updatedAt
  }
);

/**
 * Pre-save hook to validate that the referenced Event exists
 * Prevents orphaned bookings by ensuring eventId references a real event
 */
bookingSchema.pre('save', async function (next) {
  const booking = this as IBooking;

  // Only validate eventId if it's new or has been modified
  if (booking.isNew || booking.isModified('eventId')) {
    try {
      // Check if the event exists in the database
      const eventExists = await Event.exists({ _id: booking.eventId });

      if (!eventExists) {
        return next(
          new Error(
            `Event with ID ${booking.eventId} does not exist. Cannot create booking.`
          )
        );
      }
    } catch (error) {
      // Handle database errors during validation
      return next(
        new Error(`Failed to validate event reference: ${(error as Error).message}`)
      );
    }
  }

  next();
});

// Additional indexes for common queries
bookingSchema.index({ email: 1 }); // Fast lookup by email
bookingSchema.index({ eventId: 1, email: 1 }, { unique: true }); // Prevent duplicate bookings

/**
 * Export Booking model
 * Uses models cache to prevent model recompilation during hot reloads
 */
const Booking = models.Booking || model<IBooking>('Booking', bookingSchema);

export default Booking;
