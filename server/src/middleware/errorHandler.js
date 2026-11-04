import { HttpError } from '../utils/HttpError.js';

const isProduction = process.env.NODE_ENV === 'production';

// Jedno miejsce, które zamienia każdy błąd na odpowiedź JSON
export function errorHandler(err, req, res, next) {
  // Niepoprawny JSON w body (błąd z express.json())
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({
      error: { code: 'INVALID_JSON', message: 'Body nie jest poprawnym JSON-em' },
    });
  }

  // Body większe niż limit z express.json({ limit })
  if (err.type === 'entity.too.large') {
    return res.status(413).json({
      error: { code: 'PAYLOAD_TOO_LARGE', message: 'Body jest za duże' },
    });
  }

  if (err instanceof HttpError) {
    return res.status(err.status).json({
      error: { code: err.code, message: err.message, details: err.details },
    });
  }

  // Szczegóły nieznanego błędu tylko w logach serwera; stack w odpowiedzi tylko w trybie deweloperskim
  console.error(err);
  res.status(500).json({
    error: {
      code: 'INTERNAL_ERROR',
      message: 'Wewnętrzny błąd serwera',
      details: isProduction ? undefined : { message: err.message, stack: err.stack },
    },
  });
}
