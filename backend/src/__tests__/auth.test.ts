import request from 'supertest';
import { app } from '../index';
import prisma from '../utils/prisma';

const uniqueEmail = () => `test_${Date.now()}_${Math.random().toString(16).slice(2)}@lehigh.edu`;

describe('Auth routes', () => {
    beforeAll(async () => {
        process.env.NODE_ENV = 'test';
    });

    afterAll(async () => {
        // Ensure Jest exits cleanly
        await prisma.$disconnect();
    });

    test('POST /api/v1/auth/register -> 200 + creates PendingUser, then Verify -> 201', async () => {
        const email = uniqueEmail();

        const res = await request(app)
            .post('/api/v1/auth/register')
            .send({
                email,
                password: 'SecurePass123!',
                firstName: 'Test',
                lastName: 'User',
                university: 'Lehigh',
                graduationYear: 2027,
                phoneNumber: '+1234567890',
            });

        expect(res.status).toBe(200);
        
        const pending = await prisma.pendingUser.findUnique({ where: { email } });
        expect(pending).toBeDefined();

        const verifyRes = await request(app)
            .post('/api/v1/auth/verify-email')
            .send({ email, verificationCode: pending?.verificationCode });

        expect(verifyRes.status).toBe(201);
        expect(verifyRes.body).toHaveProperty('userId');
        expect(typeof verifyRes.body.userId).toBe('number');
    });
    //ensures server-side validation is enforced
    test('POST /api/v1/auth/register missing fields -> 400', async () => {
        const res = await request(app)
            .post('/api/v1/auth/register')
            .send({ email: uniqueEmail(), password: 'SecurePass123!' });

        expect(res.status).toBe(400);
        expect(res.body).toHaveProperty('error');
    });

    test('POST /api/v1/auth/login -> 200 + Set-Cookie session', async () => {
        const email = uniqueEmail();
        const password = 'SecurePass123!';

        await request(app)
            .post('/api/v1/auth/register')
            .send({
                email,
                password,
                firstName: 'Test',
                lastName: 'User',
                university: 'Lehigh',
                graduationYear: 2027,
                phoneNumber: '+1234567890',
            })
            .expect(200);

        const pending = await prisma.pendingUser.findUnique({ where: { email } });
        await request(app).post('/api/v1/auth/verify-email').send({ email, verificationCode: pending?.verificationCode }).expect(201);

        const res = await request(app)
            .post('/api/v1/auth/login')
            .send({ email, password });

        expect(res.status).toBe(200);
        expect(res.body).toHaveProperty('sessionId');
        expect(res.headers['set-cookie']).toBeDefined();
    });

    test('POST /api/v1/auth/login invalid password -> 401', async () => {
        const email = uniqueEmail();

        await request(app)
            .post('/api/v1/auth/register')
            .send({
                email,
                password: 'SecurePass123!',
                firstName: 'Test',
                lastName: 'User',
                university: 'Lehigh',
                graduationYear: 2027,
                phoneNumber: '+1234567890',
            })
            .expect(200);

        const pending = await prisma.pendingUser.findUnique({ where: { email } });
        await request(app).post('/api/v1/auth/verify-email').send({ email, verificationCode: pending?.verificationCode }).expect(201);

        const res = await request(app)
            .post('/api/v1/auth/login')
            .send({ email, password: 'WrongPassword' });

        expect(res.status).toBe(401);
        expect(res.body).toHaveProperty('error', 'Invalid credentials');
    });

    test('POST /api/v1/auth/logout -> 204', async () => {
        const email = uniqueEmail();
        const password = 'SecurePass123!';

        await request(app)
            .post('/api/v1/auth/register')
            .send({
                email,
                password,
                firstName: 'Test',
                lastName: 'User',
                university: 'Lehigh',
                graduationYear: 2027,
                phoneNumber: '+1234567890',
            })
            .expect(200);

        const pending = await prisma.pendingUser.findUnique({ where: { email } });
        await request(app).post('/api/v1/auth/verify-email').send({ email, verificationCode: pending?.verificationCode }).expect(201);

        const loginRes = await request(app)
            .post('/api/v1/auth/login')
            .send({ email, password })
            .expect(200);

        const cookies = loginRes.headers['set-cookie'];
        expect(cookies).toBeDefined();

        const logoutRes = await request(app)
            .post('/api/v1/auth/logout')
            .set('Cookie', cookies);

        expect(logoutRes.status).toBe(204);
    });
});
