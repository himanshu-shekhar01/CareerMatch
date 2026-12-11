const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const ApiError = require('../utils/ApiError');

const RESUME_DIR = path.join(__dirname, '..', 'uploads', 'resumes');
const AVATAR_DIR = path.join(__dirname, '..', 'uploads', 'avatars');

// Ensure upload folders exist
fs.mkdirSync(RESUME_DIR, { recursive: true });
fs.mkdirSync(AVATAR_DIR, { recursive: true });

const MAX_RESUME_SIZE = 5 * 1024 * 1024; // 5 MB
const MAX_AVATAR_SIZE = 2 * 1024 * 1024; // 2 MB

const safeUnlink = (filePath) => {
  if (!filePath) return;
  fs.promises.unlink(filePath).catch(() => {});
};

// ---------------- PDF Resume Upload ----------------

const resumeStorage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, RESUME_DIR),
  filename: (req, _file, cb) => {
    const uniqueSuffix = crypto.randomBytes(6).toString('hex');
    const userId = req.user?._id?.toString() || 'anon';
    cb(null, `resume-${userId}-${Date.now()}-${uniqueSuffix}.pdf`);
  },
});

const resumeFileFilter = (_req, file, cb) => {
  const isPdfMime = ['application/pdf', 'application/x-pdf'].includes(file.mimetype);
  const isPdfExt = path.extname(file.originalname || '').toLowerCase() === '.pdf';

  if (!isPdfMime || !isPdfExt) {
    return cb(new ApiError(400, 'Only valid PDF files (.pdf) are allowed.'));
  }

  cb(null, true);
};

const uploadResumePdf = multer({
  storage: resumeStorage,
  fileFilter: resumeFileFilter,
  limits: { fileSize: MAX_RESUME_SIZE },
}).single('resume');

/**
 * Validate the actual file header (magic bytes: %PDF-) on disk
 * so renamed non-PDF files are rejected even if MIME/extension were spoofed.
 */
const verifyPdfSignature = async (req, _res, next) => {
  if (!req.file) {
    return next(new ApiError(400, 'Please select a PDF resume file to upload.'));
  }

  try {
    const handle = await fs.promises.open(req.file.path, 'r');
    const buffer = Buffer.alloc(5);
    await handle.read(buffer, 0, 5, 0);
    await handle.close();

    if (buffer.toString('utf8') !== '%PDF-') {
      safeUnlink(req.file.path);
      return next(
        new ApiError(400, 'Invalid PDF file. File signature does not match a legitimate PDF document.')
      );
    }

    next();
  } catch (error) {
    safeUnlink(req.file.path);
    next(error);
  }
};

// ---------------- Profile Avatar Upload ----------------

const avatarStorage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, AVATAR_DIR),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase() || '.png';
    const uniqueSuffix = crypto.randomBytes(4).toString('hex');
    const userId = req.user?._id?.toString() || 'user';
    cb(null, `avatar-${userId}-${Date.now()}-${uniqueSuffix}${ext}`);
  },
});

const avatarFileFilter = (_req, file, cb) => {
  const allowedMimes = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'];
  const allowedExts = ['.png', '.jpg', '.jpeg', '.webp'];
  const ext = path.extname(file.originalname || '').toLowerCase();

  if (!allowedMimes.includes(file.mimetype) || !allowedExts.includes(ext)) {
    return cb(new ApiError(400, 'Only PNG, JPG, or WEBP images are allowed for profile pictures.'));
  }

  cb(null, true);
};

const uploadProfileAvatar = multer({
  storage: avatarStorage,
  fileFilter: avatarFileFilter,
  limits: { fileSize: MAX_AVATAR_SIZE },
}).single('avatar');

/**
 * Validate image magic bytes (PNG, JPEG, or WEBP).
 */
const verifyImageSignature = async (req, _res, next) => {
  if (!req.file) {
    return next(new ApiError(400, 'Please select an image file to upload.'));
  }

  try {
    const handle = await fs.promises.open(req.file.path, 'r');
    const buffer = Buffer.alloc(12);
    await handle.read(buffer, 0, 12, 0);
    await handle.close();

    const isPng = buffer.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47]));
    const isJpeg = buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
    const isWebp =
      buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buffer.subarray(8, 12).toString('ascii') === 'WEBP';

    if (!isPng && !isJpeg && !isWebp) {
      safeUnlink(req.file.path);
      return next(new ApiError(400, 'Invalid image file signature.'));
    }

    next();
  } catch (error) {
    safeUnlink(req.file.path);
    next(error);
  }
};

module.exports = {
  RESUME_DIR,
  AVATAR_DIR,
  safeUnlink,
  uploadResumePdf,
  verifyPdfSignature,
  uploadProfileAvatar,
  verifyImageSignature,
};
