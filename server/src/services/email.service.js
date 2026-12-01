import { config } from '../config/index.js';

/**
 * EmailService handles all transactional emails via the Resend REST API.
 * Keeping email logic in a dedicated service prevents controllers from being
 * coupled to a specific email provider.
 */
export class EmailService {
  static async sendEmail({ to, subject, html, text }) {
    const apiKey = config.email.resendApiKey;

    if (!apiKey || apiKey.includes('placeholder')) {
      console.warn(
        `[EmailService] RESEND_API_KEY not configured. Skipping email to ${to} ("${subject}").`
      );
      return { skipped: true };
    }

    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: config.email.from,
        to: Array.isArray(to) ? to : [to],
        subject,
        html,
        ...(text && { text }),
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      console.error('[EmailService] Resend API error:', data);
      throw new Error(data.message || 'Failed to send email via Resend');
    }

    return data;
  }

  static async sendWelcomeEmail({ to, name }) {
    return this.sendEmail({
      to,
      subject: 'Welcome to FlowDesk',
      html: `
        <div style="font-family: sans-serif; max-width: 560px; margin: 0 auto;">
          <h2>Welcome to FlowDesk, ${name}!</h2>
          <p>Your workspace has been provisioned and is ready for clients, projects, tasks, and invoicing.</p>
          <p><a href="${config.clientUrl}/login" style="display:inline-block;padding:10px 18px;background:#1d57f3;color:#fff;text-decoration:none;border-radius:6px;">Sign in to FlowDesk</a></p>
        </div>
      `,
    });
  }

  static async sendPasswordResetEmail({ to, name, resetToken }) {
    const resetUrl = `${config.clientUrl}/reset-password?token=${resetToken}`;
    return this.sendEmail({
      to,
      subject: 'Reset your FlowDesk password',
      html: `
        <div style="font-family: sans-serif; max-width: 560px; margin: 0 auto;">
          <h2>Password Reset Request</h2>
          <p>Hi ${name},</p>
          <p>Click the button below to set a new password. This link expires in 1 hour.</p>
          <p><a href="${resetUrl}" style="display:inline-block;padding:10px 18px;background:#1d57f3;color:#fff;text-decoration:none;border-radius:6px;">Reset Password</a></p>
          <p>If you did not request this, you can safely ignore this email.</p>
        </div>
      `,
    });
  }
}
