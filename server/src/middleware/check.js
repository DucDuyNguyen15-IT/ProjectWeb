// Small validators shared by the routes. Each returns true/false; routes collect a message per field.
export const isString = (v) => typeof v === 'string';
export const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
export const nonEmpty = (v) => isString(v) && v.trim() !== '';
export const isTime = (v) => isString(v) && /^([01]\d|2[0-3]):[0-5]\d$/.test(v);
export const toMinutes = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
export const toTime = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

export function isRealDate(v) {
  if (!isString(v) || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
}

// Path ids: short and made of the characters our ids use; anything else can only be a 404.
export const isId = (v) => isString(v) && v.length <= 50 && /^[A-Za-z0-9-]+$/.test(v);
