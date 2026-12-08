const { pool } = require('../config/db');

const SORT_COLUMNS = {
  id: 'id',
  student_code: 'student_code',
  first_name: 'first_name',
  last_name: 'last_name',
  course: 'course',
  gpa: 'gpa',
  enrollment_year: 'enrollment_year',
  created_at: 'created_at',
};

function createStudentModel(dbPool = pool) {
  async function findById(id) {
    const [rows] = await dbPool.query('SELECT * FROM students WHERE id = ?', [id]);
    return rows[0] || null;
  }

  async function create(studentData) {
    const columns = Object.keys(studentData);
    const placeholders = columns.map(() => '?').join(', ');
    const values = columns.map((col) => studentData[col]);

    const [result] = await dbPool.query(
      `INSERT INTO students (${columns.join(', ')}) VALUES (${placeholders})`,
      values
    );

    return findById(result.insertId);
  }

  async function findAll({
    search = '',
    course = '',
    status = '',
    page = 1,
    limit = 10,
    sortBy = 'id',
    order = 'DESC',
  } = {}) {
    const conditions = [];
    const params = [];

    if (search) {
      const pattern = `%${search}%`;
      conditions.push(
        '(student_code LIKE ? OR first_name LIKE ? OR last_name LIKE ? OR email LIKE ?)'
      );
      params.push(pattern, pattern, pattern, pattern);
    }

    if (course) {
      conditions.push('course LIKE ?');
      params.push(`%${course}%`);
    }

    if (status) {
      conditions.push('status = ?');
      params.push(status);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const safeSortColumn = SORT_COLUMNS[sortBy] || 'id';
    const safeOrder = String(order).toUpperCase() === 'ASC' ? 'ASC' : 'DESC';

    const safeLimit = Math.min(Math.max(Number(limit) || 10, 1), 100);
    const safePage = Math.max(Number(page) || 1, 1);
    const offset = (safePage - 1) * safeLimit;

    const [[countRow]] = await dbPool.query(
      `SELECT COUNT(*) AS total FROM students ${whereClause}`,
      params
    );

    const [rows] = await dbPool.query(
      `SELECT * FROM students ${whereClause} ORDER BY ${safeSortColumn} ${safeOrder} LIMIT ? OFFSET ?`,
      [...params, safeLimit, offset]
    );

    const total = Number(countRow.total) || 0;
    return {
      students: rows,
      meta: {
        total,
        page: safePage,
        limit: safeLimit,
        totalPages: total === 0 ? 0 : Math.ceil(total / safeLimit),
      },
    };
  }

  async function update(id, fields) {
    const columns = Object.keys(fields);
    if (columns.length === 0) {
      return findById(id);
    }

    const setClause = columns.map((col) => `${col} = ?`).join(', ');
    const values = columns.map((col) => fields[col]);

    const [result] = await dbPool.query(
      `UPDATE students SET ${setClause} WHERE id = ?`,
      [...values, id]
    );

    if (result.affectedRows === 0) {
      return null;
    }

    return findById(id);
  }

  async function remove(id) {
    const [result] = await dbPool.query('DELETE FROM students WHERE id = ?', [id]);
    return result.affectedRows > 0;
  }

  return {
    create,
    findAll,
    findById,
    update,
    remove,
  };
}

module.exports = {
  createStudentModel,
  studentModel: createStudentModel(pool),
};
