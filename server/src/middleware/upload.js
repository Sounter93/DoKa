import { randomUUID } from 'node:crypto';
import multer from 'multer';
import { config } from '../config.js';
import { HttpError } from '../utils/HttpError.js';

// Allowlista typów plików -> rozszerzenie zapisanego pliku.
// Rozszerzenie wybiera serwer (nie nazwa od klienta), więc express.static
// poda bezpieczny Content-Type, a helmet dokłada X-Content-Type-Options: nosniff.
export const ATTACHMENT_TYPES = {
  'image/png': '.png',
  'image/jpeg': '.jpg',
  'image/gif': '.gif',
  'image/webp': '.webp',
  'application/pdf': '.pdf',
  'text/plain': '.txt',
};
export const MAX_ATTACHMENT_SIZE = 5 * 1024 * 1024; // 5 MB

const storage = multer.diskStorage({
  destination: config.uploadsDir, // multer sam tworzy katalog
  // Losowa nazwa: brak kolizji i brak ścieżek typu ../ z nazwy od klienta
  filename: (req, file, cb) => cb(null, randomUUID() + ATTACHMENT_TYPES[file.mimetype]),
});

// Jeden plik w polu formularza "file" (multipart/form-data) -> req.file
export const uploadAttachmentFile = multer({
  storage,
  limits: { fileSize: MAX_ATTACHMENT_SIZE, files: 1 },
  fileFilter: (req, file, cb) => {
    if (Object.hasOwn(ATTACHMENT_TYPES, file.mimetype)) return cb(null, true);
    cb(new HttpError(400, 'INVALID_FILE_TYPE',
      `Niedozwolony typ pliku. Dozwolone: ${Object.keys(ATTACHMENT_TYPES).join(', ')}`));
  },
}).single('file');
