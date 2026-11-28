import * as attachmentsRepository from '../repositories/attachments.repository.js';
import { HttpError } from '../utils/HttpError.js';

// Nazwa pliku z formularza przychodzi jako latin1 - zamiana na UTF-8 (polskie znaki)
const originalName = (file) => Buffer.from(file.originalname, 'latin1').toString('utf8').slice(0, 255);

// POST /api/attachments (multipart/form-data, pole "file").
// Zwraca załącznik, którego id podaje się potem w attachmentIds przy wysyłaniu wiadomości.
export function uploadAttachment(req, res) {
  if (!req.file) {
    throw new HttpError(400, 'VALIDATION_ERROR', 'Brak pliku', [
      { field: 'file', message: 'Dodaj plik w polu formularza "file"' },
    ]);
  }
  const attachment = attachmentsRepository.create({
    uploaderId: req.user.id,
    filename: req.file.filename,
    name: originalName(req.file),
    mimeType: req.file.mimetype,
    size: req.file.size,
  });
  res.status(201).json(attachment);
}
