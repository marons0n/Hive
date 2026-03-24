import nodemailer from 'nodemailer';

const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
    },
});

export const sendVerificationEmail = async (to: string, code: string) => {
    try {
        await transporter.sendMail({
            from: `"Hive" <${process.env.EMAIL_USER}>`,
            to,
            subject: 'Hive - Verify your email address',
            html: `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                    <h2>Welcome to Hive!</h2>
                    <p>Your verification code is:</p>
                    <h1 style="color: #4A90E2; font-size: 36px; padding: 10px 0;">${code}</h1>
                    <p>This code will expire in 15 minutes.</p>
                </div>
            `,
        });
        console.log(`Verification email sent to ${to}`);
    } catch (error) {
        console.error('Error sending email:', error);
        throw error;
    }
};
