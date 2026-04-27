import { Request, Response } from 'express';
import bcrypt from 'bcrypt';
import prisma from '../utils/prisma';
import { sendVerificationEmail, sendPasswordResetEmail } from '../utils/mailer';

function generateVerificationCode(): string {
    return Math.floor(100000 + Math.random() * 900000).toString();
}

export const register = async (req: Request, res: Response) => {
    console.log('register route hit');
    console.log(req.body);
    try {
        const { email, password, firstName, lastName, university, graduationYear, phoneNumber, expoPushToken } = req.body;

        if (!email || !password || !firstName || !lastName || !university || !graduationYear || !phoneNumber) {
            return res.status(400).json({ error: 'Missing required fields' });
        }

        const existingUser = await prisma.user.findUnique({
            where: { email },
        });

        if (existingUser) {
            return res.status(409).json({ error: 'User already exists' });
        }

        const passwordHash = await bcrypt.hash(password, 10); //hash pw

        const verificationCode = generateVerificationCode();
        const expiresAt = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes

        console.log(`[REGISTER] Upserting PendingUser for ${email} with verification code: ${verificationCode}`);

        await prisma.pendingUser.upsert({
            where: { email },
            update: {
                passwordHash,
                firstName,
                lastName,
                university,
                graduationYear,
                phoneNumber,
                expoPushToken,
                verificationCode,
                expiresAt,
            },
            create: {
                email,
                passwordHash,
                firstName,
                lastName,
                university,
                graduationYear,
                phoneNumber,
                expoPushToken,
                verificationCode,
                expiresAt,
            },
        });

        try {
            console.log(`[REGISTER] Dispatching email to ${email}`);
            await sendVerificationEmail(email, verificationCode);
            console.log(`[REGISTER] Verification email successfully sent to ${email}`);
        } catch (emailError: any) {
            console.error('[REGISTER] Failed to send verification email:', emailError);
            if (emailError?.message === 'RateLimitExceeded') {
                return res.status(429).json({ error: 'Please wait a minute before requesting another email.' });
            }
            if (emailError?.code === 'EAUTH' || emailError?.code === 'EMAIL_NOT_CONFIGURED' || emailError?.message === 'EmailServiceNotConfigured') {
                return res.status(500).json({ error: 'Email service is misconfigured. Please contact support.' });
            }
            return res.status(500).json({ error: 'Failed to send verification email' });
        }

        return res.status(200).json({
            message: 'Verification email sent',
        });
    } catch (error) {
        console.error('Registration error:', error);
        return res.status(500).json({ error: 'Internal server error' });
    }
};

export const verifyEmail = async (req: Request, res: Response) => {
    console.log('[VERIFY-EMAIL] Route hit');
    console.log('[VERIFY-EMAIL] Payload:', req.body);
    try {
        const { email, verificationCode } = req.body;

        if (!email || !verificationCode) {
            console.log('[VERIFY-EMAIL] Missing email or code');
            return res.status(400).json({ error: 'Missing email or verification code' });
        }

        console.log(`[VERIFY-EMAIL] Looking up PendingUser for ${email}`);
        const pendingUser = await prisma.pendingUser.findUnique({
            where: { email }
        });

        if (!pendingUser) {
            console.log(`[VERIFY-EMAIL] No pending user found for ${email}`);
            return res.status(404).json({ error: 'No pending registration found for this email' });
        }

        if (pendingUser.verificationCode !== verificationCode) {
            console.log(`[VERIFY-EMAIL] Code mismatch. Expected: ${pendingUser.verificationCode}, Received: ${verificationCode}`);
            return res.status(400).json({ error: 'Invalid verification code' });
        }

        if (new Date() > pendingUser.expiresAt) {
            console.log(`[VERIFY-EMAIL] Code for ${email} expired at ${pendingUser.expiresAt}`);
            return res.status(400).json({ error: 'Verification code has expired' });
        }

        console.log(`[VERIFY-EMAIL] Code verified! Creating actual user for ${email}...`);
        // Check if user somehow was registered in the meantime
        const existingUser = await prisma.user.findUnique({
            where: { email }
        });

        if (existingUser) {
            return res.status(409).json({ error: 'User already exists' });
        }

        const user = await prisma.user.create({
            data: {
                email: pendingUser.email,
                passwordHash: pendingUser.passwordHash,
                firstName: pendingUser.firstName,
                lastName: pendingUser.lastName,
                university: pendingUser.university,
                graduationYear: pendingUser.graduationYear,
                phoneNumber: pendingUser.phoneNumber,
                expoPushToken: pendingUser.expoPushToken,
            },
        });

        console.log(`[VERIFY-EMAIL] Actual user created with ID: ${user.id}`);

        console.log(`[VERIFY-EMAIL] Deleting PendingUser record for ${email}`);
        await prisma.pendingUser.delete({
            where: { email }
        });

        console.log(`[VERIFY-EMAIL] Process complete. User ${email} successfully registered and verified!`);
        return res.status(201).json({
            message: 'Email verified and registration successful',
            userId: user.id,
        });
    } catch (error) {
        console.error('Email verification error:', error);
        return res.status(500).json({ error: 'Internal server error' });
    }
};

export const forgotPassword = async (req: Request, res: Response) => {
    try {
        const { email } = req.body;

        if (!email) {
            return res.status(400).json({ error: 'Missing email' });
        }

        const user = await prisma.user.findUnique({
            where: { email },
        });

        if (!user) {
            return res.status(404).json({ error: 'No user found with this email' });
        }

        const verificationCode = generateVerificationCode();
        const expiresAt = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes

        await prisma.passwordReset.upsert({
            where: { email },
            update: {
                verificationCode,
                expiresAt,
            },
            create: {
                email,
                verificationCode,
                expiresAt,
            },
        });

        try {
            await sendPasswordResetEmail(email, verificationCode);
        } catch (emailError: any) {
            console.error('[FORGOT-PASSWORD] Failed to send email:', emailError);
            if (emailError?.message === 'RateLimitExceeded') {
                return res.status(429).json({ error: 'Please wait a minute before requesting another email.' });
            }
            if (emailError?.code === 'EAUTH' || emailError?.code === 'EMAIL_NOT_CONFIGURED' || emailError?.message === 'EmailServiceNotConfigured') {
                return res.status(500).json({ error: 'Email service is misconfigured. Please contact support.' });
            }
            return res.status(500).json({ error: 'Failed to send password reset email' });
        }

        return res.status(200).json({ message: 'Password reset code sent to email' });
    } catch (error) {
        console.error('Forgot password error:', error);
        return res.status(500).json({ error: 'Internal server error' });
    }
};

export const resetPassword = async (req: Request, res: Response) => {
    try {
        const { email, verificationCode, newPassword } = req.body;

        if (!email || !verificationCode || !newPassword) {
            return res.status(400).json({ error: 'Missing email, verification code, or new password' });
        }

        const passwordReset = await prisma.passwordReset.findUnique({
            where: { email }
        });

        if (!passwordReset) {
            return res.status(404).json({ error: 'No password reset request found for this email' });
        }

        if (passwordReset.verificationCode !== verificationCode) {
            return res.status(400).json({ error: 'Invalid verification code' });
        }

        if (new Date() > passwordReset.expiresAt) {
            return res.status(400).json({ error: 'Verification code has expired' });
        }

        const user = await prisma.user.findUnique({
            where: { email }
        });

        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }

        const passwordHash = await bcrypt.hash(newPassword, 10);

        await prisma.user.update({
            where: { email },
            data: { passwordHash }
        });

        await prisma.passwordReset.delete({
            where: { email }
        });

        return res.status(200).json({ message: 'Password has been safely reset' });
    } catch (error) {
        console.error('Reset password error:', error);
        return res.status(500).json({ error: 'Internal server error' });
    }
};

export const checkEmail = async (req: Request, res: Response) => {
    try {
        const { email } = req.body;

        if (!email) {
            return res.status(400).json({ error: 'Missing email' });
        }

        const existingUser = await prisma.user.findUnique({
            where: { email },
        });

        if (existingUser) {
            return res.status(409).json({ error: 'User already exists' });
        }

        return res.status(200).json({ message: 'Email is available' });
    } catch (error) {
        console.error('Check email error:', error);
        return res.status(500).json({ error: 'Internal server error' });
    }
};

export const login = async (req: Request, res: Response) => {
    console.log('login route hit');

    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ error: 'Missing email or password' });
        }

        const user = await prisma.user.findUnique({
            where: { email },
        });

        if (!user) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        const isMatch = await bcrypt.compare(password, user.passwordHash);

        if (!isMatch) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        // Update last login (non-critical; don't block login if this fails)
        try {
            await prisma.user.update({
                where: { id: user.id },
                data: { lastLogin: new Date() },
            });
        } catch (e) {
            console.warn('[LOGIN] Failed to update lastLogin:', e);
        }

        if (!req.session) {
            return res.status(500).json({ error: 'Session middleware not available' });
        }

        // Regenerate + explicitly save before responding so the cookie/session
        // is persisted before the frontend immediately calls /users/me.
        req.session.regenerate((regenErr) => {
            if (regenErr) {
                console.error('Session regenerate error:', regenErr);
                return res.status(500).json({ error: 'Session error (regenerate failed)' });
            }

            (req.session as any).userId = user.id;

            req.session.save((saveErr) => {
                if (saveErr) {
                    console.error('Session save error:', saveErr);
                    return res.status(500).json({ error: 'Session error (save failed)' });
                }

                return res.status(200).json({
                    sessionId: req.sessionID,
                    user: {
                        id: user.id,
                        email: user.email,
                        firstName: user.firstName,
                        lastName: user.lastName,
                        profilePicture: user.profilePictureUrl,
                    },
                });
            });
        });
    } catch (error) {
        console.error('Login error:', error);
        return res.status(500).json({ error: 'Internal server error' });
    }
};

export const logout = (req: Request, res: Response) => {
    req.session.destroy((err) => {
        if (err) {
            console.error('Logout error:', err);
            return res.status(500).json({ error: 'Could not log out' });
        }
        return res.status(204).send();
    });
};
