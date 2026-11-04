import { HttpError } from '../utils/HttpError.js';

// Sprawdza dane schematem Zod; błąd -> 400 z listą pól
function parse(schema, data, message) {
  const result = schema.safeParse(data);
  if (!result.success) {
    const details = result.error.issues.map((issue) => ({
      field: issue.path.join('.'),
      message: issue.message,
    }));
    throw new HttpError(400, 'VALIDATION_ERROR', message, details);
  }
  return result.data;
}

// Poprawne body (tylko pola ze schematu) trafia z powrotem do req.body
export const validateBody = (schema) => (req, res, next) => {
  req.body = parse(schema, req.body ?? {}, 'Niepoprawne dane');
  next();
};

// W Express 5 req.query jest tylko do odczytu, więc wynik zapisujemy w req.validatedQuery
export const validateQuery = (schema) => (req, res, next) => {
  req.validatedQuery = parse(schema, req.query, 'Niepoprawne parametry zapytania');
  next();
};

export const validateParams = (schema) => (req, res, next) => {
  parse(schema, req.params, 'Niepoprawne parametry ścieżki');
  next();
};
