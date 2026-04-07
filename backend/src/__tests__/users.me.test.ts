import request from 'supertest';
import { app } from '../index';
import prisma from '../utils/prisma';

const uniqueEmail = () => `test_${Date.now()}_${Math.random().toString(16).slice(2)}@lehigh.edu`;

const registerAndLogin = async (agent: any) => {
    const email = uniqueEmail();
    const password = 'SecurePass123!';

    await agent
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
    await agent.post('/api/v1/auth/verify-email').send({ email, verificationCode: pending?.verificationCode }).expect(201);

    const loginRes = await agent
        .post('/api/v1/auth/login')
        .send({ email, password })
        .expect(200);

    const userId = Number(loginRes.body?.user?.id);
    return { email, password, userId };
};

describe('/users/me routes', () => {
    afterAll(async () => {
        await prisma.$disconnect();
    });

    test('GET /api/v1/users/me without session -> 401', async () => {
        const res = await request(app).get('/api/v1/users/me');
        expect(res.status).toBe(401);
        expect(res.body).toHaveProperty('error', 'Unauthorized');
    });

    test('PUT /api/v1/users/me without session -> 401', async () => {
        const res = await request(app)
            .put('/api/v1/users/me')
            .send({ firstName: 'Nope' });

        expect(res.status).toBe(401);
        expect(res.body).toHaveProperty('error', 'Unauthorized');
    });

    test('DELETE /api/v1/users/me without session -> 401', async () => {
        const res = await request(app).delete('/api/v1/users/me');
        expect(res.status).toBe(401);
        expect(res.body).toHaveProperty('error', 'Unauthorized');
    });

    test('GET /api/v1/users/me -> 200 + current user', async () => {
        const agent = request.agent(app);
        const { email } = await registerAndLogin(agent);

        const res = await agent.get('/api/v1/users/me');

        expect(res.status).toBe(200);
        expect(res.body).toHaveProperty('user');
        expect(res.body.user).toHaveProperty('email', email);
        expect(res.body.user).toHaveProperty('firstName');
        expect(res.body.user).toHaveProperty('lastName');
        expect(res.body.user).toHaveProperty('university');
        expect(res.body.user).toHaveProperty('graduationYear');
        expect(res.body.user).toHaveProperty('createdAt');

        // cleanup (optional): remove test user
        await agent.delete('/api/v1/users/me');
    });

    test('PUT /api/v1/users/me -> 200 + updates current user', async () => {
        const agent = request.agent(app);
        await registerAndLogin(agent);

        const updateRes = await agent
            .put('/api/v1/users/me')
            .send({ firstName: 'Updated', bio: 'Updated bio', graduationYear: 2028 });

        expect(updateRes.status).toBe(200);
        expect(updateRes.body).toHaveProperty('user');
        expect(updateRes.body.user).toHaveProperty('firstName', 'Updated');
        expect(updateRes.body.user).toHaveProperty('bio', 'Updated bio');
        expect(updateRes.body.user).toHaveProperty('graduationYear', 2028);

        const meRes = await agent.get('/api/v1/users/me');
        expect(meRes.status).toBe(200);
        expect(meRes.body.user).toHaveProperty('firstName', 'Updated');
        expect(meRes.body.user).toHaveProperty('bio', 'Updated bio');

        // cleanup
        await agent.delete('/api/v1/users/me');
    });

    test('DELETE /api/v1/users/me -> 204 + deletes user and clears session', async () => {
        const agent = request.agent(app);
        const { userId } = await registerAndLogin(agent);

        const delRes = await agent.delete('/api/v1/users/me');
        expect(delRes.status).toBe(204);

        const user = await prisma.user.findUnique({ where: { id: userId } });
        expect(user).toBeNull();

        const meRes = await agent.get('/api/v1/users/me');
        expect(meRes.status).toBe(401);
        expect(meRes.body).toHaveProperty('error', 'Unauthorized');
    });
});
