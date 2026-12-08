const { describe, it, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { PassThrough } = require('node:stream');
const http = require('node:http');
const { createApp } = require('../src/app');
const { createStudentModel } = require('../src/models/studentModel');

function createInMemoryStudentModel() {
  let nextId = 1;
  let rows = [];

  function reset() {
    nextId = 1;
    rows = [];
  }

  function makeDupError(field) {
    const err = new Error(`Duplicate entry for key '${field}'`);
    err.code = 'ER_DUP_ENTRY';
    err.sqlMessage = `Duplicate entry for key 'uq_students_${field}'`;
    return err;
  }

  return {
    reset,
    async create(data) {
      if (rows.some((r) => r.email === data.email)) {
        throw makeDupError('email');
      }
      if (rows.some((r) => r.student_code === data.student_code)) {
        throw makeDupError('student_code');
      }
      const now = new Date().toISOString();
      const record = {
        id: nextId++,
        phone: null,
        date_of_birth: null,
        gender: null,
        department: null,
        enrollment_year: null,
        gpa: null,
        status: 'active',
        address: null,
        ...data,
        created_at: now,
        updated_at: now,
      };
      rows.push(record);
      return { ...record };
    },

    async findAll({ search = '', course = '', status = '', page = 1, limit = 10, sortBy = 'id', order = 'DESC' } = {}) {
      let filtered = [...rows];
      if (search) {
        const q = search.toLowerCase();
        filtered = filtered.filter((r) =>
          [r.student_code, r.first_name, r.last_name, r.email].some((v) =>
            String(v || '').toLowerCase().includes(q)
          )
        );
      }
      if (course) {
        const c = course.toLowerCase();
        filtered = filtered.filter((r) => String(r.course || '').toLowerCase().includes(c));
      }
      if (status) {
        filtered = filtered.filter((r) => r.status === status);
      }

      const dir = String(order).toUpperCase() === 'ASC' ? 1 : -1;
      filtered.sort((a, b) => {
        const av = a[sortBy] ?? '';
        const bv = b[sortBy] ?? '';
        if (av < bv) return -1 * dir;
        if (av > bv) return 1 * dir;
        return 0;
      });

      const safeLimit = Math.min(Math.max(Number(limit) || 10, 1), 100);
      const safePage = Math.max(Number(page) || 1, 1);
      const start = (safePage - 1) * safeLimit;
      const paged = filtered.slice(start, start + safeLimit).map((r) => ({ ...r }));

      return {
        students: paged,
        meta: {
          total: filtered.length,
          page: safePage,
          limit: safeLimit,
          totalPages: filtered.length === 0 ? 0 : Math.ceil(filtered.length / safeLimit),
        },
      };
    },

    async findById(id) {
      const found = rows.find((r) => r.id === id);
      return found ? { ...found } : null;
    },

    async update(id, fields) {
      const idx = rows.findIndex((r) => r.id === id);
      if (idx === -1) return null;

      if (fields.email && rows.some((r) => r.id !== id && r.email === fields.email)) {
        throw makeDupError('email');
      }
      if (fields.student_code && rows.some((r) => r.id !== id && r.student_code === fields.student_code)) {
        throw makeDupError('student_code');
      }

      rows[idx] = {
        ...rows[idx],
        ...fields,
        updated_at: new Date().toISOString(),
      };
      return { ...rows[idx] };
    },

    async remove(id) {
      const initialLen = rows.length;
      rows = rows.filter((r) => r.id !== id);
      return rows.length < initialLen;
    },
  };
}

describe('Student Management REST API', () => {
  const model = createInMemoryStudentModel();
  let dbConnected = true;
  const app = createApp({
    studentModel: model,
    verifyConnection: async () => {
      if (!dbConnected) {
        throw new Error('connect ECONNREFUSED 127.0.0.1:3306');
      }
      return { connected: true, database: 'student_management_db' };
    },
  });

  beforeEach(() => {
    model.reset();
    dbConnected = true;
  });

  async function requestJson(path, options = {}) {
    const method = (options.method || 'GET').toUpperCase();
    const bodyText = options.body || '';
    const headers = {
      'content-type': 'application/json',
      ...(bodyText ? { 'content-length': String(Buffer.byteLength(bodyText)) } : {}),
      ...(options.headers || {}),
    };

    const socket = new PassThrough();
    socket.remoteAddress = '127.0.0.1';

    const req = new http.IncomingMessage(socket);
    req.url = path;
    req.method = method;
    req.headers = headers;
    if (bodyText) {
      req.push(bodyText);
    }
    req.push(null);

    return new Promise((resolve, reject) => {
      const res = new http.ServerResponse(req);
      const chunks = [];

      res.write = (chunk) => {
        chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
        return true;
      };
      res.end = (chunk) => {
        if (chunk) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
        const raw = Buffer.concat(chunks).toString('utf8');
        try {
          resolve({ status: res.statusCode, body: raw ? JSON.parse(raw) : null });
        } catch (err) {
          reject(err);
        }
      };

      app(req, res, reject);
    });
  }

  const validStudent = {
    student_code: 'STU-2026-001',
    first_name: 'Aarav',
    last_name: 'Sharma',
    email: 'Aarav.Sharma@Example.edu',
    phone: '+91-9876543210',
    date_of_birth: '2004-05-14',
    gender: 'male',
    course: 'B.Tech Computer Science',
    department: 'Computer Science',
    enrollment_year: 2023,
    gpa: 8.75,
    status: 'active',
    address: 'Bengaluru, Karnataka',
  };

  it('reports healthy database connectivity on GET /api/health', async () => {
    const { status, body } = await requestJson('/api/health');
    assert.equal(status, 200);
    assert.equal(body.success, true);
    assert.equal(body.database, 'connected');
  });

  it('reports 503 on GET /api/health when MySQL is unavailable', async () => {
    dbConnected = false;
    const { status, body } = await requestJson('/api/health');
    assert.equal(status, 503);
    assert.equal(body.success, false);
    assert.equal(body.database, 'disconnected');
  });

  it('registers a student via POST /api/students and normalizes fields', async () => {
    const { status, body } = await requestJson('/api/students', {
      method: 'POST',
      body: JSON.stringify(validStudent),
    });

    assert.equal(status, 201);
    assert.equal(body.success, true);
    assert.equal(body.data.id, 1);
    assert.equal(body.data.email, 'aarav.sharma@example.edu');
    assert.equal(body.data.status, 'active');
  });

  it('rejects invalid payloads and duplicate email/student_code', async () => {
    const badRes = await requestJson('/api/students', {
      method: 'POST',
      body: JSON.stringify({ first_name: 'OnlyFirst', email: 'not-an-email', gpa: 15 }),
    });
    assert.equal(badRes.status, 400);
    assert.equal(badRes.body.success, false);
    assert.ok(Array.isArray(badRes.body.errors));
    assert.ok(badRes.body.errors.length >= 4);

    await requestJson('/api/students', {
      method: 'POST',
      body: JSON.stringify(validStudent),
    });

    const dupEmail = await requestJson('/api/students', {
      method: 'POST',
      body: JSON.stringify({ ...validStudent, student_code: 'STU-2026-999' }),
    });
    assert.equal(dupEmail.status, 409);
    assert.match(dupEmail.body.message, /email/i);

    const dupCode = await requestJson('/api/students', {
      method: 'POST',
      body: JSON.stringify({ ...validStudent, email: 'other@example.edu' }),
    });
    assert.equal(dupCode.status, 409);
    assert.match(dupCode.body.message, /student_code/i);
  });

  it('retrieves all students with search, status filtering, and pagination', async () => {
    await requestJson('/api/students', {
      method: 'POST',
      body: JSON.stringify(validStudent),
    });
    await requestJson('/api/students', {
      method: 'POST',
      body: JSON.stringify({
        student_code: 'STU-2026-002',
        first_name: 'Priya',
        last_name: 'Nair',
        email: 'priya.nair@example.edu',
        course: 'B.Tech Data Science',
        status: 'graduated',
      }),
    });

    const all = await requestJson('/api/students?page=1&limit=1');
    assert.equal(all.status, 200);
    assert.equal(all.body.data.length, 1);
    assert.equal(all.body.meta.total, 2);
    assert.equal(all.body.meta.totalPages, 2);

    const filtered = await requestJson('/api/students?search=Priya&status=graduated');
    assert.equal(filtered.status, 200);
    assert.equal(filtered.body.data.length, 1);
    assert.equal(filtered.body.data[0].student_code, 'STU-2026-002');
  });

  it('retrieves, updates (PUT & PATCH), and deletes a student by ID', async () => {
    const created = await requestJson('/api/students', {
      method: 'POST',
      body: JSON.stringify(validStudent),
    });
    const id = created.body.data.id;

    const getRes = await requestJson(`/api/students/${id}`);
    assert.equal(getRes.status, 200);
    assert.equal(getRes.body.data.first_name, 'Aarav');

    const putRes = await requestJson(`/api/students/${id}`, {
      method: 'PUT',
      body: JSON.stringify({
        ...validStudent,
        course: 'B.Tech AI & ML',
        gpa: 9.2,
      }),
    });
    assert.equal(putRes.status, 200);
    assert.equal(putRes.body.data.course, 'B.Tech AI & ML');
    assert.equal(putRes.body.data.gpa, 9.2);

    const patchRes = await requestJson(`/api/students/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'graduated' }),
    });
    assert.equal(patchRes.status, 200);
    assert.equal(patchRes.body.data.status, 'graduated');

    const delRes = await requestJson(`/api/students/${id}`, { method: 'DELETE' });
    assert.equal(delRes.status, 200);
    assert.equal(delRes.body.success, true);

    const afterDel = await requestJson(`/api/students/${id}`);
    assert.equal(afterDel.status, 404);
  });

  it('returns 400 for non-numeric student IDs and 404 for unknown routes', async () => {
    const badId = await requestJson('/api/students/abc');
    assert.equal(badId.status, 400);

    const notFound = await requestJson('/api/unknown-endpoint');
    assert.equal(notFound.status, 404);
  });
});

describe('studentModel SQL parameterization', () => {
  it('generates parameterized SQL queries for CRUD operations', async () => {
    const queries = [];
    const mockPool = {
      async query(sql, params) {
        queries.push({ sql, params });
        if (sql.startsWith('INSERT INTO')) return [{ insertId: 7 }];
        if (sql.startsWith('SELECT COUNT(*)')) return [[{ total: 1 }]];
        if (sql.startsWith('SELECT * FROM students WHERE id = ?')) return [[{ id: 7, first_name: 'Test' }]];
        if (sql.startsWith('SELECT * FROM students')) return [[{ id: 7, first_name: 'Test' }]];
        if (sql.startsWith('UPDATE students')) return [{ affectedRows: 1 }];
        if (sql.startsWith('DELETE FROM students')) return [{ affectedRows: 1 }];
        return [[]];
      },
    };

    const sqlModel = createStudentModel(mockPool);
    await sqlModel.create({ student_code: 'S1', first_name: 'Test', last_name: 'User', email: 't@e.com', course: 'CS' });
    await sqlModel.findAll({ search: 'Test', status: 'active', page: 2, limit: 5 });
    await sqlModel.update(7, { gpa: 9.0 });
    const removed = await sqlModel.remove(7);

    assert.equal(removed, true);
    assert.ok(queries.some((q) => q.sql.includes('INSERT INTO students') && q.params.includes('S1')));
    assert.ok(queries.some((q) => q.sql.includes('LIMIT ? OFFSET ?') && q.params.slice(-2)[0] === 5 && q.params.slice(-1)[0] === 5));
    assert.ok(queries.some((q) => q.sql.includes('UPDATE students SET gpa = ? WHERE id = ?')));
    assert.ok(queries.some((q) => q.sql.includes('DELETE FROM students WHERE id = ?')));
  });
});
