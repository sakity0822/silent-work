const multer = require('multer');
const path = require('path');

// ファイルサイズ制限: 20MB
const MAX_FILE_SIZE = 20 * 1024 * 1024;

// 許可する MIME タイプ
const ALLOWED_MIMES = [
  'image/jpeg',
  'image/png',
  'image/gif',
  'image/webp',
  'application/pdf',
  'application/zip',
  'application/x-zip-compressed',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document', // docx
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', // xlsx
  'text/plain',
  'text/csv',
];

function getUploadMiddleware() {
  // S3 が設定されている場合
  if (process.env.AWS_ACCESS_KEY_ID && process.env.AWS_BUCKET_NAME) {
    try {
      const { S3Client } = require('@aws-sdk/client-s3');
      const multerS3 = require('multer-s3');

      const s3Config = {
        credentials: {
          accessKeyId: process.env.AWS_ACCESS_KEY_ID,
          secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
        },
        region: process.env.AWS_REGION || 'ap-northeast-1',
      };

      if (process.env.S3_ENDPOINT) {
        s3Config.endpoint = process.env.S3_ENDPOINT;
        s3Config.forcePathStyle = true;
      }

      const s3 = new S3Client(s3Config);

      return multer({
        storage: multerS3({
          s3,
          bucket: process.env.AWS_BUCKET_NAME,
          key: (_req, file, cb) => {
            const uniqueName = `${Date.now()}-${Math.random().toString(36).substring(2)}${path.extname(file.originalname)}`;
            cb(null, `submissions/${uniqueName}`);
          },
        }),
        limits: { fileSize: MAX_FILE_SIZE },
        fileFilter: (_req, file, cb) => {
          if (ALLOWED_MIMES.includes(file.mimetype)) {
            cb(null, true);
          } else {
            cb(new Error('このファイル形式はアップロードできません'));
          }
        },
      });
    } catch (err) {
      console.warn('S3 not configured, falling back to memory storage:', err.message);
    }
  }

  // フォールバック: メモリストレージ（MVP 開発用）
  return multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: MAX_FILE_SIZE },
    fileFilter: (_req, file, cb) => {
      if (ALLOWED_MIMES.includes(file.mimetype)) {
        cb(null, true);
      } else {
        cb(new Error('このファイル形式はアップロードできません'));
      }
    },
  });
}

function getFileUrl(file) {
  // S3 アップロードの場合
  if (file.location) return file.location;

  // メモリストレージの場合（MVP: 実際には保存しない）
  return `memory://${Date.now()}-${file.originalname}`;
}

module.exports = { getUploadMiddleware, getFileUrl };
