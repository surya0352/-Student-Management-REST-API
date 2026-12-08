const ALLOWED_GENDERS = ['male', 'female', 'other'];
const ALLOWED_STATUSES = ['active', 'inactive', 'graduated', 'suspended'];
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const PHONE_REGEX = /^[+\d][\d\s\-()]{5,19}$/;

const REQUIRED_FIELDS = ['student_code', 'first_name', 'last_name', 'email', 'course'];
const UPDATABLE_FIELDS = [
  'student_code',
  'first_name',
  'last_name',
  'email',
  'phone',
  'date_of_birth',
  'gender',
  'course',
  'department',
  'enrollment_year',
  'gpa',
  'status',
  'address',
];

function parsePositiveIntId(rawId) {
  if (typeof rawId === 'number' && Number.isInteger(rawId) && rawId > 0) {
    return rawId;
  }
  if (typeof rawId === 'string' && /^[1-9]\d*$/.test(rawId.trim())) {
    const parsed = Number(rawId.trim());
    return Number.isSafeInteger(parsed) ? parsed : null;
  }
  return null;
}

function isValidCalendarDate(dateStr) {
  if (!DATE_REGEX.test(dateStr)) return false;
  const [year, month, day] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(year, month - 1, day));
  return (
    dt.getUTCFullYear() === year &&
    dt.getUTCMonth() === month - 1 &&
    dt.getUTCDate() === day
  );
}

function normalizeString(value) {
  return typeof value === 'string' ? value.trim() : value;
}

function validateStudentPayload(payload, { isPartial = false } = {}) {
  const errors = [];

  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return {
      valid: false,
      errors: ['Request body must be a JSON object.'],
      data: {},
    };
  }

  const data = {};

  if (!isPartial) {
    for (const field of REQUIRED_FIELDS) {
      const val = payload[field];
      if (val === undefined || val === null || String(val).trim() === '') {
        errors.push(`"${field}" is required.`);
      }
    }
  }

  const hasField = (key) => Object.prototype.hasOwnProperty.call(payload, key);

  if (hasField('student_code')) {
    const val = normalizeString(payload.student_code);
    if (typeof val !== 'string' || val.length < 2 || val.length > 30) {
      errors.push('"student_code" must be a string between 2 and 30 characters.');
    } else {
      data.student_code = val;
    }
  }

  for (const nameField of ['first_name', 'last_name']) {
    if (hasField(nameField)) {
      const val = normalizeString(payload[nameField]);
      if (typeof val !== 'string' || val.length < 1 || val.length > 100) {
        errors.push(`"${nameField}" must be a non-empty string up to 100 characters.`);
      } else {
        data[nameField] = val;
      }
    }
  }

  if (hasField('email')) {
    const val = normalizeString(payload.email);
    if (typeof val !== 'string' || val.length > 150 || !EMAIL_REGEX.test(val)) {
      errors.push('"email" must be a valid email address.');
    } else {
      data.email = val.toLowerCase();
    }
  }

  if (hasField('phone')) {
    if (payload.phone === null || payload.phone === '') {
      data.phone = null;
    } else {
      const val = normalizeString(payload.phone);
      if (typeof val !== 'string' || !PHONE_REGEX.test(val)) {
        errors.push('"phone" must be 6-20 characters containing digits and optional +, -, spaces, or parentheses.');
      } else {
        data.phone = val;
      }
    }
  }

  if (hasField('date_of_birth')) {
    if (payload.date_of_birth === null || payload.date_of_birth === '') {
      data.date_of_birth = null;
    } else {
      const val = normalizeString(payload.date_of_birth);
      if (typeof val !== 'string' || !isValidCalendarDate(val)) {
        errors.push('"date_of_birth" must be a valid date in YYYY-MM-DD format.');
      } else {
        data.date_of_birth = val;
      }
    }
  }

  if (hasField('gender')) {
    if (payload.gender === null || payload.gender === '') {
      data.gender = null;
    } else {
      const val = typeof payload.gender === 'string' ? payload.gender.trim().toLowerCase() : payload.gender;
      if (!ALLOWED_GENDERS.includes(val)) {
        errors.push(`"gender" must be one of: ${ALLOWED_GENDERS.join(', ')}.`);
      } else {
        data.gender = val;
      }
    }
  }

  if (hasField('course')) {
    const val = normalizeString(payload.course);
    if (typeof val !== 'string' || val.length < 1 || val.length > 120) {
      errors.push('"course" must be a non-empty string up to 120 characters.');
    } else {
      data.course = val;
    }
  }

  if (hasField('department')) {
    if (payload.department === null || payload.department === '') {
      data.department = null;
    } else {
      const val = normalizeString(payload.department);
      if (typeof val !== 'string' || val.length > 120) {
        errors.push('"department" must be a string up to 120 characters.');
      } else {
        data.department = val;
      }
    }
  }

  if (hasField('enrollment_year')) {
    if (payload.enrollment_year === null || payload.enrollment_year === '') {
      data.enrollment_year = null;
    } else {
      const year = Number(payload.enrollment_year);
      if (!Number.isInteger(year) || year < 1950 || year > 2100) {
        errors.push('"enrollment_year" must be an integer between 1950 and 2100.');
      } else {
        data.enrollment_year = year;
      }
    }
  }

  if (hasField('gpa')) {
    if (payload.gpa === null || payload.gpa === '') {
      data.gpa = null;
    } else {
      const gpa = Number(payload.gpa);
      if (!Number.isFinite(gpa) || gpa < 0 || gpa > 10) {
        errors.push('"gpa" must be a number between 0 and 10.');
      } else {
        data.gpa = Number(gpa.toFixed(2));
      }
    }
  }

  if (hasField('status')) {
    const val = typeof payload.status === 'string' ? payload.status.trim().toLowerCase() : payload.status;
    if (!ALLOWED_STATUSES.includes(val)) {
      errors.push(`"status" must be one of: ${ALLOWED_STATUSES.join(', ')}.`);
    } else {
      data.status = val;
    }
  } else if (!isPartial) {
    data.status = 'active';
  }

  if (hasField('address')) {
    if (payload.address === null || payload.address === '') {
      data.address = null;
    } else {
      const val = normalizeString(payload.address);
      if (typeof val !== 'string' || val.length > 1000) {
        errors.push('"address" must be a string up to 1000 characters.');
      } else {
        data.address = val;
      }
    }
  }

  if (isPartial && Object.keys(data).length === 0 && errors.length === 0) {
    errors.push(`At least one updatable field (${UPDATABLE_FIELDS.join(', ')}) must be provided.`);
  }

  return {
    valid: errors.length === 0,
    errors,
    data,
  };
}

module.exports = {
  ALLOWED_GENDERS,
  ALLOWED_STATUSES,
  UPDATABLE_FIELDS,
  parsePositiveIntId,
  validateStudentPayload,
};
