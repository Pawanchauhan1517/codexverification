const mongoose = require('mongoose');

const DocumentSchema = new mongoose.Schema(
{
  employeeId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Employee',
    required: true,
    index: true
  },

  type: {
    type: String,
    enum: ['offerLetter', 'relievingLetter', 'recommendationLetter'],
    required: [true, 'Document type is required']
  },

  fileName: {
    type: String,
    required: [true, 'File name is required'],
    trim: true,
    maxlength: [255, 'File name too long']
  },

  fileUrl: {
    type: String,
    required: [true, 'File URL is required'],
    trim: true,
    match: [/^https?:\/\/.+/, 'Invalid file URL']
  },

  cloudinaryPublicId: {
    type: String,
    required: [true, 'Cloudinary ID is required'],
    trim: true
  },

  mimeType: {
    type: String,
    enum: [
      'application/pdf',
      'image/jpeg',
      'image/png'
    ],
    default: 'application/pdf'
  },

  size: {
    type: Number,
    min: [1, 'File size must be greater than 0'],
    max: [5 * 1024 * 1024, 'File size cannot exceed 5MB'] // 5MB limit
  },

  uploadedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Admin',
    required: true
  }

},
{
  timestamps: true
}
);


// Indexes for performance
DocumentSchema.index({ employeeId: 1, type: 1 });
DocumentSchema.index({ createdAt: -1 });


// Virtual field (file size in KB)
DocumentSchema.virtual('sizeKB').get(function () {
  return this.size ? (this.size / 1024).toFixed(2) : 0;
});


// Include virtuals in response
DocumentSchema.set('toJSON', { virtuals: true });
DocumentSchema.set('toObject', { virtuals: true });


module.exports = mongoose.model('Document', DocumentSchema);