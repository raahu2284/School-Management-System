/**
 * Map SQLite constraint errors to user-friendly HTTP responses.
 */
export function handleDbError(res, err) {
  const msg = String(err?.message || '');
  if (err?.code === 11000 || msg.includes('duplicate key')) {
    return res.status(409).json({ error: 'A record with this unique identifier already exists.' });
  }
  if (msg.includes('UNIQUE constraint failed')) {
    return res.status(409).json({ error: 'A record with this unique identifier already exists.' });
  }
  if (msg.includes('FOREIGN KEY constraint failed') || msg.includes('CHECK constraint failed')) {
    return res.status(400).json({ error: 'Invalid reference or field value provided.' });
  }
  console.error(err);
  return res.status(500).json({ error: 'Internal server error' });
}

/**
 * Validate required string/number fields on request body.
 */
export function missingFields(body, required) {
  return required.filter((field) => {
    const val = body?.[field];
    return val === undefined || val === null || String(val).trim() === '';
  });
}
