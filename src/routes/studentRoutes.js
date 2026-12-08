const express = require('express');
const { createStudentController } = require('../controllers/studentController');

function createStudentRouter(studentModel) {
  const router = express.Router();
  const controller = createStudentController(studentModel);

  router.post('/', controller.registerStudent);
  router.get('/', controller.getAllStudents);
  router.get('/:id', controller.getStudentById);
  router.put('/:id', controller.updateStudent);
  router.patch('/:id', controller.patchStudent);
  router.delete('/:id', controller.deleteStudent);

  return router;
}

module.exports = {
  createStudentRouter,
};
