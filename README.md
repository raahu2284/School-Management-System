# School-Management-System

## Verification email configuration

For Render, the backend can send OTP email through the Gmail API over HTTPS.
This uses your Gmail account and does not require a custom sender domain. Set
`GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REFRESH_TOKEN`, and
`MAIL_FROM` in the backend environment. `MAIL_FROM` must match the Gmail account
authorized by the OAuth refresh token.

To create the OAuth credentials:

1. Create a Google Cloud project and enable the Gmail API.
2. Configure the OAuth consent screen and create a Web application OAuth client.
   Add `https://developers.google.com/oauthplayground` as an authorized redirect
   URI if using the OAuth Playground.
3. In the [OAuth 2.0 Playground](https://developers.google.com/oauthplayground/),
   use your own client credentials and authorize the
   `https://www.googleapis.com/auth/gmail.send` scope. Exchange the code and
   save the returned refresh token securely.

Google OAuth apps left in External/Testing status issue refresh tokens that
expire after 7 days for Gmail scopes. For long-running use, review Google's
OAuth publishing and verification requirements.

To configure the Render backend through GitHub Actions, add these repository
secrets: `RENDER_API_KEY`, `RENDER_SERVICE_ID`, `GOOGLE_CLIENT_ID`,
`GOOGLE_CLIENT_SECRET`, `GOOGLE_REFRESH_TOKEN`, and `MAIL_FROM`. Run
**Configure Render email** from the Actions tab on the `main` branch. The
workflow updates these backend variables, removes the old `MAIL_PASS` and
`RESEND_API_KEY` variables from the Render service, and triggers a deploy.
Secret values are not printed in workflow logs.

For local development, Gmail SMTP remains available with `MAIL_FROM` and
`MAIL_PASS`. Resend remains available with `RESEND_API_KEY` and a sender domain
verified with Resend.
