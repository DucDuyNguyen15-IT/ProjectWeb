// Resource routers mounted under /api after auth, catalog and files (each file follows one docs/api/ file).
import conversations from './conversations.js';
import schedule from './schedule.js';
import bookings from './bookings.js';
import payments from './payments.js';
import reminders from './reminders.js';
import jobs from './jobs.js';
import gallery from './gallery.js';
import admin from './admin.js';

export const optionalRouters = [conversations, schedule, bookings, payments, reminders, jobs, gallery, admin];
