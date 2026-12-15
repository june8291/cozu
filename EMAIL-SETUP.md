# Resend email setup

COZU sends contact notifications and password-reset messages through the Resend HTTPS API. It no longer uses Gmail SMTP.

## Resend account setup

1. Add a domain you control in Resend and publish the DNS records Resend provides so the domain is verified for sending.
2. Add a sender using that verified domain, for example `COZU <no-reply@example.com>`.
3. Create a Resend API key with sending access. Keep the key private and do not commit it to the project.

## Windows environment variables

Create these as Windows user environment variables if Eclipse/Tomcat runs under your signed-in Windows account:

- `COZU_RESEND_API_KEY` — the Resend API key.
- `COZU_RESEND_FROM` — the verified sender, for example `COZU <no-reply@example.com>`.

Open **System Properties → Advanced → Environment Variables** to add them. Restart Eclipse and Tomcat after saving so the server receives the new values. If Tomcat runs as a Windows service under a different account, configure the variables for the account that runs that service.

Once the values and sender domain are configured, rebuild the COZU WAR and redeploy it. Contact message storage and recipient-address settings remain in the COZU database; Resend handles delivery for contact notifications and password resets.
