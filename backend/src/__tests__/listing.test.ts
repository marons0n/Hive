import request from 'supertest';
import { app } from '../index';
import prisma from '../utils/prisma';

const uniqueEmail = () => `test_${Date.now()}_${Math.random().toString(16).slice(2)}@lehigh.edu`;
const uniqueCategoryName = () => `test_category_${Date.now()}_${Math.random().toString(16).slice(2)}`;

describe('Listing routes', () => {
    afterAll(async () => {
        await prisma.$disconnect();
    });

    test('POST /api/v1/listings -> 201 + creates listing', async () => {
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
        expect(loginRes.body?.user?.id).toBeDefined();

        const userId = Number(loginRes.body.user.id);

        const category = await prisma.category.create({
            data: {
                name: uniqueCategoryName(),
                description: 'Test category',
            },
            select: { id: true, name: true },
        });

        const createRes = await request(app)
            .post('/api/v1/listings')
            .set('Cookie', cookies)
            .send({
                title: 'Test Listing',
                description: 'A listing created by Jest',
                price: 100,
                categoryIds: [category.id],
                listingType: 'ITEM',
                isTradeable: true,
            });

        expect(createRes.status).toBe(201);
        expect(createRes.body).toHaveProperty('id');
        expect(createRes.body).toHaveProperty('userId', userId);
        expect(createRes.body).toHaveProperty('title', 'Test Listing');
        expect(createRes.body).toHaveProperty('status', 'ACTIVE');
        expect(createRes.body).toHaveProperty('categories');
        expect(Array.isArray(createRes.body.categories)).toBe(true);
        expect(createRes.body.categories.length).toBe(1);
        expect(createRes.body.categories[0]).toMatchObject({ id: category.id, name: category.name });

        const listingId = Number(createRes.body.id);
        expect(Number.isFinite(listingId)).toBe(true);

        const listing = await prisma.listing.findUnique({
            where: { id: listingId },
            include: { listingCategories: true },
        });

        expect(listing).not.toBeNull();
        expect(listing!.userId).toBe(userId);
        expect(listing!.title).toBe('Test Listing');
        expect(listing!.type).toBe('ITEM');
        expect(listing!.status).toBe('ACTIVE');

        expect(listing!.listingCategories.length).toBe(1);
        expect(listing!.listingCategories[0].categoryId).toBe(category.id);
    });

    test('POST /api/v1/listings without session -> 401', async () => {
        const res = await request(app)
            .post('/api/v1/listings')
            .send({
                title: 'Should Fail',
                description: 'No session cookie',
                price: 1,
                categoryIds: [1],
                listingType: 'ITEM',
                isTradeable: false,
            });

        expect(res.status).toBe(401);
        expect(res.body).toHaveProperty('error', 'Unauthorized');
    });
});
