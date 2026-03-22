import request from 'supertest';
import { app } from '../index';
import prisma from '../utils/prisma';

const uniqueEmail = () => `msg_${Date.now()}_${Math.random().toString(16).slice(2)}@lehigh.edu`;

describe('Messages routes (POC)', () => {
    afterAll(async () => {
        await prisma.$disconnect();
    });

    test('POST /api/v1/messages requires auth -> 401', async () => {
        const res = await request(app)
            .post('/api/v1/messages')
            .send({ recipientId: 123, content: 'hello' });

        expect(res.status).toBe(401);
    });

    test('Send a message and fetch thread -> 201 then 200', async () => {
        const emailA = uniqueEmail();
        const emailB = uniqueEmail();
        const password = 'SecurePass123!';

        await request(app).post('/api/v1/auth/register').send({
            email: emailA,
            password,
            firstName: 'Alice',
            lastName: 'Sender',
            university: 'Lehigh',
            graduationYear: 2027,
            phoneNumber: '+1111111111',
        });

        const regB = await request(app).post('/api/v1/auth/register').send({
            email: emailB,
            password,
            firstName: 'Bob',
            lastName: 'Receiver',
            university: 'Lehigh',
            graduationYear: 2027,
            phoneNumber: '+1222222222',
        });

        expect(regB.status).toBe(201);
        const recipientId = regB.body.userId;
        expect(typeof recipientId).toBe('number');

        const loginA = await request(app).post('/api/v1/auth/login').send({
            email: emailA,
            password,
        });
        expect(loginA.status).toBe(200);
        const cookies = loginA.headers['set-cookie'];
        expect(cookies).toBeDefined();

        const sendRes = await request(app)
            .post('/api/v1/messages')
            .set('Cookie', cookies)
            .send({ recipientId, content: 'Hi Bob' });

        expect(sendRes.status).toBe(201);
        expect(sendRes.body).toHaveProperty('id');
        expect(sendRes.body).toMatchObject({ recipientId, content: 'Hi Bob' });

        const threadRes = await request(app)
            .get(`/api/v1/messages/with/${recipientId}`)
            .set('Cookie', cookies);

        expect(threadRes.status).toBe(200);
        expect(Array.isArray(threadRes.body.messages)).toBe(true);
        expect(threadRes.body.messages.length).toBeGreaterThanOrEqual(1);
        expect(threadRes.body.messages[0]).toHaveProperty('content');
    });
});
