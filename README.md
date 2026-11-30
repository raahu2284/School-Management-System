# School-Management-System

## Verification email configuration

The backend uses Resend over HTTPS when `RESEND_API_KEY` is configured. Set
`RESEND_API_KEY` and `MAIL_FROM` in the backend environment; `MAIL_FROM` must be
an address on a domain verified with Resend. Add these values to the Render
backend service's Environment settings and redeploy. Keep API keys out of
source control.

Without `RESEND_API_KEY`, local development can continue to use Gmail SMTP with
`MAIL_FROM` and `MAIL_PASS`.