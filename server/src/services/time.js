// Dates and times in Vietnam time (+07:00), as the contract writes them.
import { config } from '../config.js';

const VN = 7 * 3600 * 1000;
// Date → "2026-10-23T13:00:00+07:00"
export const vnIso = (d) => (d ? `${new Date(new Date(d).getTime() + VN).toISOString().slice(0, 19)}+07:00` : null);
// "Today" of the story: the date of APP_NOW.
export const today = () => vnIso(config.appNow).slice(0, 10);
// "2026-10-24" → "24/10/2026"
export const viDate = (d) => d.split('-').reverse().join('/');
// A Vietnam date + "HH:mm" minus h hours, as a Date.
export const minusHours = (date, time, h) => new Date(new Date(`${date}T${time}:00+07:00`).getTime() - h * 3600 * 1000);
const WEEKDAYS = ['Chủ nhật', 'thứ Hai', 'thứ Ba', 'thứ Tư', 'thứ Năm', 'thứ Sáu', 'thứ Bảy'];
export const weekday = (date) => WEEKDAYS[new Date(`${date}T00:00:00Z`).getUTCDay()];
