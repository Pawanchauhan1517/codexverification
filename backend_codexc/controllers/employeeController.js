const Employee = require('../models/Employee');
const Document = require('../models/Document');
const generateUniqueCode = require('../utils/generateCode');
const logAudit = require('../utils/logger');
const { uploadToCloudinary } = require('../services/documentService');




// CREATE EMPLOYEE
const createEmployee = async (req, res, next) => {
  try {
    const { firstName, lastName, email } = req.body;

    if (!firstName || !lastName || !email) {
      return res.status(400).json({
        success: false,
        message: 'First name, last name and email are required'
      });
    }

    const existing = await Employee.exists({ email });
    if (existing) {
      return res.status(400).json({
        success: false,
        message: 'Employee already exists'
      });
    }

    // safer loop (max 5 tries)
    let verificationCode;
    for (let i = 0; i < 5; i++) {
      verificationCode = generateUniqueCode();
      const exists = await Employee.exists({ verificationCode });
      if (!exists) break;
    }

    const employee = await Employee.create({
      ...req.body,
      verificationCode
    });

    
    await logAudit({
      action: 'EMPLOYEE_CREATE',
      userId: req.admin?._id || null, 
      employeeId: employee._id,
      ip: req.ip,
      userAgent: req.get('User-Agent')
    });

    res.status(201).json({ success: true, data: employee });

  } catch (error) {
    next(error);
  }
};
// GET EMPLOYEES
const getEmployees = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, parseInt(req.query.limit) || 10);
    const skip = (page - 1) * limit;

    const [employees, total] = await Promise.all([
      Employee.find().sort({ createdAt: -1 }).skip(skip).limit(limit),
      Employee.countDocuments()
    ]);

    res.json({
      success: true,
      data: employees,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    });

  } catch (error) {
    next(error);
  }
};


// GET EMPLOYEE BY ID
const getEmployeeById = async (req, res, next) => {
  try {
    const employee = await Employee.findById(req.params.id);

    if (!employee) {
      return res.status(404).json({
        success: false,
        message: 'Employee not found'
      });
    }

    res.json({ success: true, data: employee });

  } catch (error) {
    next(error);
  }
};


// UPDATE EMPLOYEE
const updateEmployee = async (req, res, next) => {
  try {
    
    delete req.body.verificationCode;
    delete req.body._id;

    const employee = await Employee.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );

    if (!employee) {
      return res.status(404).json({
        success: false,
        message: 'Employee not found'
      });
    }

    await logAudit({
      action: 'EMPLOYEE_UPDATE',
      userId: req.admin._id,
      employeeId: employee._id,
      details: req.body,
      ip: req.ip,
      userAgent: req.get('User-Agent')
    });

    res.json({ success: true, data: employee });

  } catch (error) {
    next(error);
  }
};


// DELETE EMPLOYEE
const deleteEmployee = async (req, res, next) => {
  try {
    const employee = await Employee.findById(req.params.id);

    if (!employee) {
      return res.status(404).json({
        success: false,
        message: 'Employee not found'
      });
    }

    // delete related documents
    await Document.deleteMany({ employeeId: employee._id });

    await employee.deleteOne(); 

    await logAudit({
      action: 'EMPLOYEE_DELETE',
      userId: req.admin._id,
      employeeId: employee._id,
      ip: req.ip,
      userAgent: req.get('User-Agent')
    });

    res.json({
      success: true,
      message: 'Employee removed'
    });

  } catch (error) {
    next(error);
  }
};




const uploadDocument = async (req, res, next) => {
  try {
    if (!req.file || !req.file.buffer) {
      return res.status(400).json({
        success: false,
        message: 'No file uploaded'
      });
    }

    const employee = await Employee.findById(req.params.id);
    if (!employee) {
      return res.status(404).json({
        success: false,
        message: 'Employee not found'
      });
    }

    const allowedTypes = ['offerLetter', 'relievingLetter', 'recommendationLetter'];
    const { type } = req.body;

    if (!allowedTypes.includes(type)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid document type'
      });
    }

    const result = await uploadToCloudinary(
      req.file.buffer,
      req.file.originalname
    );

    const document = await Document.create({
      employeeId: employee._id,
      type,
      fileName: req.file.originalname,
      fileUrl: result.secure_url,
      cloudinaryPublicId: result.public_id,
      mimeType: req.file.mimetype,
      size: req.file.size,
      uploadedBy: req.admin?._id || null 
    });

    console.log("Saved Document:", document); 

    res.status(201).json({ success: true, data: document });

  } catch (error) {
    next(error);
  }
};
// GET DOCUMENTS
const getEmployeeDocuments = async (req, res, next) => {
  try {
    const documents = await Document.find({ employeeId: req.params.id })
      .sort({ createdAt: -1 });

    res.json({ success: true, data: documents });

  } catch (error) {
    next(error);
  }
};


module.exports = {
  createEmployee,
  getEmployees,
  getEmployeeById,
  updateEmployee,
  deleteEmployee,
  uploadDocument,
  getEmployeeDocuments
};