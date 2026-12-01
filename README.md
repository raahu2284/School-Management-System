# School-Management-System

## Verification email configuration

The backend uses Resend over HTTPS when `RESEND_API_KEY` is configured. Set
`RESEND_API_KEY` and `MAIL_FROM` in the backend environment; `MAIL_FROM` must be
an address on a domain verified with Resend. Add these values to the Render
backend service's Environment settings and redeploy. Keep API keys out of
source control.

Without `RESEND_API_KEY`, local development can continue to use Gmail SMTP with
`MAIL_FROM` and `MAIL_PASS`.

To configure the Render service through GitHub Actions instead, add these
repository secrets: `RENDER_API_KEY`, `RENDER_SERVICE_ID`, `RESEND_API_KEY`, and
`MAIL_FROM`. Run **Configure Render email** from the Actions tab on the `main`
branch. The workflow updates the two mail environment variables on the Render
service and triggers a deploy; it does not expose their values in the workflow
logs. Use a Render API key and Resend API key that you have not shared publicly.