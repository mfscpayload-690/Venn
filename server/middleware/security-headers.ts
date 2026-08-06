import { defineEventHandler, setHeader } from 'h3';

export default defineEventHandler((event) => {
  // Prevent MIME type sniffing
  setHeader(event, 'X-Content-Type-Options', 'nosniff');

  // Prevent Clickjacking / Framing
  setHeader(event, 'X-Frame-Options', 'DENY');

  // XSS protection
  setHeader(event, 'X-XSS-Protection', '1; mode=block');

  // Referrer policy
  setHeader(event, 'Referrer-Policy', 'strict-origin-when-cross-origin');

  // Content Security Policy (allows Google fonts and self API calls)
  setHeader(
    event,
    'Content-Security-Policy',
    "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: https:;"
  );
});
