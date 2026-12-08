const { AppError } = require('../middleware/errorHandler');
const {
  ALLOWED_STATUSES,
  parsePositiveIntId,
  validateStudentPayload,
} = require('../utils/validators');

function createStudentController(studentModel) {
  async function registerStudent(req, res, next) {
    try {
      const { valid, errors, data } = validateStudentPayload(req.body, { isPartial: false });
      if (!valid) {
        return next(new AppError('Validation failed.', 400, errors));
      }

      const created = await studentModel.create(data);
      return res.status(201).json({
        success: true,
        message: 'Student registered successfully.',
        data: created,
      });
    } catch (err) {
      return next(err);
    }
  }

  async function getAllStudents(req, res, next) {
    try {
      const { search = '', course = '', status = '', page = '1', limit = '10', sortBy = 'id', order = 'DESC' } =
        req.query;

      const normalizedStatus = typeof status === 'string' ? status.trim().toLowerCase() : '';
      if (normalizedStatus && !ALLOWED_STATUSES.includes(normalizedStatus)) {
        return next(
          new AppError('Validation failed.', 400, [
            `"status" query parameter must be one of: ${ALLOWED_STATUSES.join(', ')}.`,
          ])
        );
      }

      const result = await studentModel.findAll({
        search: typeof search === 'string' ? search.trim() : '',
        course: typeof course === 'string' ? course.trim() : '',
        status: normalizedStatus,
        page: Number(page) || 1,
        limit: Number(limit) || 10,
        sortBy,
        order,
      });

      return res.status(200).json({
        success: true,
        data: result.students,
        meta: result.meta,
      });
    } catch (err) {
      return next(err);
    }
  }

  async function getStudentById(req, res, next) {
    try {
      const id = parsePositiveIntId(req.params.id);
      if (!id) {
        return next(new AppError('Invalid student ID. Must be a positive integer.', 400));
      }

      const student = await studentModel.findById(id);
      if (!student) {
        return next(new AppError(`Student with ID ${id} not found.`, 404));
      }

      return res.status(200).json({
        success: true,
        data: student,
      });
    } catch (err) {
      return next(err);
    }
  }

  async function updateStudentByMode(req, res, next, isPartial) {
    try {
      const id = parsePositiveIntId(req.params.id);
      if (!id) {
        return next(new AppError('Invalid student ID. Must be a positive integer.', 400));
      }

      const { valid, errors, data } = validateStudentPayload(req.body, { isPartial });
      if (!valid) {
        return next(new AppError('Validation failed.', 400, errors));
      }

      const updated = await studentModel.update(id, data);
      if (!updated) {
        return next(new AppError(`Student with ID ${id} not found.`, 404));
      }

      return res.status(200).json({
        success: true,
        message: 'Student updated successfully.',
        data: updated,
      });
    } catch (err) {
      return next(err);
    }
  }

  function updateStudent(req, res, next) {
    return updateStudentByMode(req, res, next, false);
  }

  function patchStudent(req, res, next) {
    return updateStudentByMode(req, res, next, true);
  }

  async function deleteStudent(req, res, next) {
    try {
      const id = parsePositiveIntId(req.params.id);
      if (!id) {
        return next(new AppError('Invalid student ID. Must be a positive integer.', 400));
      }

      const deleted = await studentModel.remove(id);
      if (!deleted) {
        return next(new AppError(`Student with ID ${id} not found.`, 404));
      }

      return res.status(200).json({
        success: true,
        message: 'Student deleted successfully.',
      });
    } catch (err) {
      return next(err);
    }
  }

  return {
    registerStudent,
    getAllStudents,
    getStudentById,
    updateStudent,
    patchStudent,
    deleteStudent,
  };
}

module.exports = {
  createStudentController,
};
