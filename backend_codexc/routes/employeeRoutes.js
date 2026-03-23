const express = require('express');

const {
  createEmployee,
  getEmployees,
  getEmployeeById,
  updateEmployee,
  deleteEmployee,
  uploadDocument,
  getEmployeeDocuments,
} = require('../controllers/employeeController');

const { protect } = require('../middleware/authMiddleware');
const { upload } = require('../services/documentService');
const { limiter, verificationLimiter } = require('../middleware/rateLimiter');

const router = express.Router();

router.use(limiter);

router.use(protect);

router.post('/', createEmployee);




router.get('/', getEmployees);

router.post(
  '/:id/documents',
  verificationLimiter,
  upload.single('file'),
  uploadDocument
);

// Get documents
router.get('/:id/documents', getEmployeeDocuments);


router.route('/:id')
  .get(getEmployeeById)
  .put(updateEmployee)
  .delete(deleteEmployee);

module.exports = router;