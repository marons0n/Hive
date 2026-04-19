import nodemailer from 'nodemailer';
import path from 'path';

const lastEmailSentAt = new Map<string, number>();

function checkRateLimit(to: string) {
    const lastSent = lastEmailSentAt.get(to);
    const now = Date.now();
    if (lastSent && now - lastSent < 60000) {
        throw new Error('RateLimitExceeded');
    }
    lastEmailSentAt.set(to, now);
}

const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
    },
});

function assertEmailConfig() {
    if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
        const err = new Error('EmailServiceNotConfigured');
        (err as any).code = 'EMAIL_NOT_CONFIGURED';
        throw err;
    }
}

export const sendVerificationEmail = async (to: string, code: string) => {
    checkRateLimit(to);
    assertEmailConfig();
    if (process.env.NODE_ENV === 'test') {
        console.log(`[TEST MODE] Mock email sent to ${to} with code ${code}`);
        return;
    }
    try {
        await transporter.sendMail({
            from: `"Hive" <${process.env.EMAIL_USER}>`,
            to,
            subject: 'Hive - Verify your email address',
            html: `
                <!DOCTYPE html>
                <html>
                <head>
                <meta charset="UTF-8">
                </head>
                <body style="margin: 0; padding: 0; background-color: #f4f7f6; font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;">
                    <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #f4f7f6; padding: 40px 0;">
                        <tr>
                            <td align="center">
                                <table width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width: 600px; background-color: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 4px 10px rgba(0,0,0,0.1);">
                                    <tr>
                                        <td align="center" style="background-color: #ffb800; padding: 30px 20px;">
                                            <img src="cid:hivelogo" alt="Hive" style="display: block; max-width: 150px; height: auto;" />
                                        </td>
                                    </tr>
                                    <tr>
                                        <td style="padding: 40px 30px; color: #333333; line-height: 1.6;">
                                            <h2 style="color: #1a1a1a; margin-top: 0; font-size: 22px;">Verify your email address</h2>
                                            <p style="font-size: 16px; color: #444444;">Welcome to Hive! We're excited to have you on board. To complete your registration, please enter the verification code below in the app:</p>
                                            
                                            <div style="text-align: center; margin: 35px 0;">
                                                <div style="background-color: #fff9e6; border: 2px dashed #ffb800; border-radius: 8px; padding: 15px 30px; font-size: 36px; font-weight: bold; color: #333333; letter-spacing: 8px; display: inline-block;">
                                                    ${code}
                                                </div>
                                            </div>
                                            
                                            <p style="color: #777777; font-size: 14px; margin-bottom: 0;">This code will expire in 15 minutes. If you didn't request this code, you can safely ignore this email.</p>
                                        </td>
                                    </tr>
                                    <tr>
                                        <td style="padding: 20px; text-align: center; color: #aaaaaa; font-size: 12px; background-color: #f9f9f9; border-top: 1px solid #eeeeee;">
                                            &copy; ${new Date().getFullYear()} Hive. All rights reserved.
                                        </td>
                                    </tr>
                                </table>
                            </td>
                        </tr>
                    </table>
                </body>
                </html>
            `,
            attachments: [
                {
                    filename: 'primary-black.png',
                    path: path.join(process.cwd(), 'src/assets/images/primary-black.png'),
                    cid: 'hivelogo'
                }
            ]
        });
        console.log(`Verification email sent to ${to}`);
    } catch (error) {
        console.error('Error sending email:', error);
        throw error;
    }
};

export const sendPasswordResetEmail = async (to: string, code: string) => {
    checkRateLimit(to);
    assertEmailConfig();
    if (process.env.NODE_ENV === 'test') {
        console.log(`[TEST MODE] Mock password reset email sent to ${to} with code ${code}`);
        return;
    }
    try {
        await transporter.sendMail({
            from: `"Hive" <${process.env.EMAIL_USER}>`,
            to,
            subject: 'Hive - Reset your password',
            html: `
                <!DOCTYPE html>
                <html>
                <head>
                <meta charset="UTF-8">
                </head>
                <body style="margin: 0; padding: 0; background-color: #f4f7f6; font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;">
                    <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #f4f7f6; padding: 40px 0;">
                        <tr>
                            <td align="center">
                                <table width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width: 600px; background-color: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 4px 10px rgba(0,0,0,0.1);">
                                    <tr>
                                        <td align="center" style="background-color: #ffb800; padding: 30px 20px;">
                                            <img src="cid:hivelogo" alt="Hive" style="display: block; max-width: 150px; height: auto;" />
                                        </td>
                                    </tr>
                                    <tr>
                                        <td style="padding: 40px 30px; color: #333333; line-height: 1.6;">
                                            <h2 style="color: #1a1a1a; margin-top: 0; font-size: 22px;">Reset your password</h2>
                                            <p style="font-size: 16px; color: #444444;">We received a request to reset your password. Please enter the verification code below in the app to proceed:</p>
                                            
                                            <div style="text-align: center; margin: 35px 0;">
                                                <div style="background-color: #fff9e6; border: 2px dashed #ffb800; border-radius: 8px; padding: 15px 30px; font-size: 36px; font-weight: bold; color: #333333; letter-spacing: 8px; display: inline-block;">
                                                    ${code}
                                                </div>
                                            </div>
                                            
                                            <p style="color: #777777; font-size: 14px; margin-bottom: 0;">This code will expire in 15 minutes. If you didn't request a password reset, you can safely ignore this email.</p>
                                        </td>
                                    </tr>
                                    <tr>
                                        <td style="padding: 20px; text-align: center; color: #aaaaaa; font-size: 12px; background-color: #f9f9f9; border-top: 1px solid #eeeeee;">
                                            &copy; ${new Date().getFullYear()} Hive. All rights reserved.
                                        </td>
                                    </tr>
                                </table>
                            </td>
                        </tr>
                    </table>
                </body>
                </html>
            `,
            attachments: [
                {
                    filename: 'primary-black.png',
                    path: path.join(process.cwd(), 'src/assets/images/primary-black.png'),
                    cid: 'hivelogo'
                }
            ]
        });
        console.log(`Password reset email sent to ${to}`);
    } catch (error) {
        console.error('Error sending email:', error);
        throw error;
    }
};
