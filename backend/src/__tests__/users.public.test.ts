import request from 'supertest';
import { app } from '../index';
import prisma from '../utils/prisma';

const uniqueEmail = () => `test_${Date.now()}_${Math.random().toString(16).slice(2)}@lehigh.edu`;

const createUser = async () => {
    const user = await prisma.user.create({
        data: {
            email: uniqueEmail(),
            passwordHash: 'hashed',
            firstName: 'Public',
            lastName: 'User',
            university: 'Lehigh',
            graduationYear: 2027,
            phoneNumber: '+1234567890',
        },
        select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            university: true,
        },
    });

    return user;
};

describe('Public user routes', () => {
    afterAll(async () => {
        await prisma.$disconnect();
    });

    test('GET /api/v1/users/:id invalid id -> 400', async () => {
        const res = await request(app).get('/api/v1/users/not-a-number');
        expect(res.status).toBe(400);
        expect(res.body).toHaveProperty('error', 'Invalid userId');
    });

    test('GET /api/v1/users/:id missing user -> 404', async () => {
        const res = await request(app).get('/api/v1/users/999999999');
        expect(res.status).toBe(404);
        expect(res.body).toHaveProperty('error', 'User not found');
    });

    test('GET /api/v1/users/:id -> 200 + user shape', async () => {
        const user = await createUser();

        const res = await request(app).get(`/api/v1/users/${user.id}`);
        expect(res.status).toBe(200);
        expect(res.body).toHaveProperty('id', user.id);
        expect(res.body).toHaveProperty('firstName', user.firstName);
        expect(res.body).toHaveProperty('lastName', user.lastName);
        expect(res.body).toHaveProperty('university', user.university);
        expect(res.body).toHaveProperty('rating');
        expect(res.body).toHaveProperty('totalReviews');
        expect(res.body).toHaveProperty('memberSince');

        // cleanup
        await prisma.user.delete({ where: { id: user.id } });
    });

    test('GET /api/v1/users/:id/listings invalid id -> 400', async () => {
        const res = await request(app).get('/api/v1/users/abc/listings?status=ACTIVE');
        expect(res.status).toBe(400);
        expect(res.body).toHaveProperty('error', 'Invalid userId');
    });

    test('GET /api/v1/users/:id/listings missing user -> 404', async () => {
        const res = await request(app).get('/api/v1/users/999999999/listings?status=ACTIVE');
        expect(res.status).toBe(404);
        expect(res.body).toHaveProperty('error', 'User not found');
    });

    test('GET /api/v1/users/:id/listings?status=ACTIVE -> 200 + listings page', async () => {
        const user = await createUser();

        const listing = await prisma.listing.create({
            data: {
                userId: user.id,
                title: 'User Listing',
                description: 'Test listing for user listings route',
                price: '$10',
                type: 'ITEM',
                isTradable: false,
                status: 'ACTIVE',
            },
            select: { id: true },
        });

        await prisma.listingImage.create({
            data: {
                listingId: listing.id,
                imageUrl: 'https://example.com/image.jpg',
                thumbnailUrl: 'https://example.com/thumb.jpg',
                displayOrder: 0,
            },
        });

        const res = await request(app).get(`/api/v1/users/${user.id}/listings?status=ACTIVE`);

        expect(res.status).toBe(200);
        expect(res.body).toHaveProperty('content');
        expect(Array.isArray(res.body.content)).toBe(true);
        expect(res.body).toHaveProperty('totalElements');
        expect(res.body).toHaveProperty('totalPages');
        expect(res.body).toHaveProperty('currentPage', 0);

        expect(res.body.content.length).toBe(1);
        expect(res.body.content[0]).toHaveProperty('id', listing.id);
        expect(res.body.content[0]).toHaveProperty('status', 'ACTIVE');
        expect(res.body.content[0]).toHaveProperty('images');
        expect(Array.isArray(res.body.content[0].images)).toBe(true);

        // cleanup
        await prisma.listingImage.deleteMany({ where: { listingId: listing.id } });
        await prisma.listing.delete({ where: { id: listing.id } });
        await prisma.user.delete({ where: { id: user.id } });
    });

    test('GET /api/v1/users/:id/listings invalid status -> 400', async () => {
        const user = await createUser();

        const res = await request(app).get(`/api/v1/users/${user.id}/listings?status=NOPE`);
        expect(res.status).toBe(400);
        expect(res.body).toHaveProperty('error', 'Invalid status');

        await prisma.user.delete({ where: { id: user.id } });
    });
});
