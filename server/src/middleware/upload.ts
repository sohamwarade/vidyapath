import multer from 'multer';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { v2 as cloudinary } from 'cloudinary';
import { env, hasCloudinary } from '../config/env.js';

const uploadDir = path.resolve(process.cwd(), 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

if (hasCloudinary) {
  cloudinary.config({
    cloud_name: env.CLOUDINARY_CLOUD_NAME,
    api_key: env.CLOUDINARY_API_KEY,
    api_secret: env.CLOUDINARY_API_SECRET,
  });
}

const ALLOWED_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml']);
const MAX_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || '.jpg';
    const safeExt = ['.jpg', '.jpeg', '.png', '.webp', '.svg'].includes(ext) ? ext : '.jpg';
    cb(null, `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${safeExt}`);
  },
});

export const imageUpload = multer({
  storage,
  limits: { fileSize: MAX_SIZE_BYTES },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIMES.has(file.mimetype)) {
      cb(new Error('Only JPEG, PNG, WebP, and SVG images are allowed.'));
      return;
    }
    cb(null, true);
  },
});

export async function persistUploadedImage(
  file: Express.Multer.File,
  folder = 'general'
): Promise<{ url: string; provider: 'LOCAL' | 'CLOUDINARY'; filename: string }> {
  if (hasCloudinary) {
    const result = await cloudinary.uploader.upload(file.path, {
      folder: `vidyapath/${folder}`,
      resource_type: 'image',
    });
    fs.unlink(file.path, () => {});
    return {
      url: result.secure_url,
      provider: 'CLOUDINARY',
      filename: result.public_id,
    };
  }
  return {
    url: `/uploads/${file.filename}`,
    provider: 'LOCAL',
    filename: file.filename,
  };
}

export function deleteLocalUploadIfExists(url: string) {
  if (!url.startsWith('/uploads/')) return;
  const filename = path.basename(url);
  const fullPath = path.join(uploadDir, filename);
  if (fullPath.startsWith(uploadDir) && fs.existsSync(fullPath)) {
    fs.unlink(fullPath, () => {});
  }
}
