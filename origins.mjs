// HTTP CORS and browser WebSocket handshakes share the same policy.
export function originPolicy(port, configured = '') {
  const allowed = new Set(['http://localhost:' + port, 'http://127.0.0.1:' + port]);
  for (const value of configured.split(',').map(s => s.trim()).filter(Boolean)) {
    const url = new URL(value);
    if (url.protocol !== 'https:' || url.origin !== value) {
      throw new Error('ALLOWED_ORIGINS requires exact HTTPS origins without paths');
    }
    allowed.add(value);
  }
  return origin => origin === undefined || allowed.has(origin);
}
