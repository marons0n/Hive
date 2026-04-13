import request from 'supertest';
import { app } from '../index';
import prisma from '../utils/prisma';

const uniqueEmail = () => `test_${Date.now()}_${Math.random().toString(16).slice(2)}@lehigh.edu`;
const uniqueCategoryName = () => `test_category_${Date.now()}_${Math.random().toString(16).slice(2)}`;

describe('Listing routes', () => {
    afterAll(async () => {
        await prisma.$disconnect();
    });

    const registerAndLogin = async () => {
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
        await request(app)
            .post('/api/v1/auth/verify-email')
            .send({ email, verificationCode: pending?.verificationCode })
            .expect(201);

        const loginRes = await request(app)
            .post('/api/v1/auth/login')
            .send({ email, password })
            .expect(200);

        const setCookieHeader = loginRes.headers['set-cookie'];
        const cookies = Array.isArray(setCookieHeader) ? setCookieHeader : setCookieHeader ? [setCookieHeader] : [];
        expect(cookies.length).toBeGreaterThan(0);
        expect(loginRes.body?.user?.id).toBeDefined();

        return {
            cookies,
            userId: Number(loginRes.body.user.id),
        };
    };

    const createListing = async (cookies: string[]) => {
        const category = await prisma.category.create({
            data: { name: uniqueCategoryName(), description: 'Test category' },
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
            })
            .expect(201);

        const listingId = Number(createRes.body.id);
        expect(Number.isFinite(listingId)).toBe(true);

        return { listingId, category };
    };

    test('POST /api/v1/listings -> 201 + creates listing', async () => {
        const { cookies, userId } = await registerAndLogin();

        const { listingId, category } = await createListing(cookies);

        const createRes = await request(app)
            .get(`/api/v1/listings/${listingId}`)
            .set('Cookie', cookies);

        expect(createRes.status).toBe(200);
        expect(createRes.body).toHaveProperty('id', listingId);
        expect(createRes.body).toHaveProperty('userId', userId);
        expect(createRes.body).toHaveProperty('title', 'Test Listing');
        expect(createRes.body).toHaveProperty('status', 'ACTIVE');
        expect(createRes.body).toHaveProperty('id');
        expect(createRes.body).toHaveProperty('userId', userId);
        expect(createRes.body).toHaveProperty('title', 'Test Listing');
        expect(createRes.body).toHaveProperty('status', 'ACTIVE');
        expect(createRes.body).toHaveProperty('categories');
        expect(Array.isArray(createRes.body.categories)).toBe(true);
        expect(createRes.body.categories.length).toBe(1);
        expect(createRes.body.categories[0]).toMatchObject({ id: category.id, name: category.name });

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

    test('POST /api/v1/listings with trade preferences -> 201 + valid trade preferences in response', async () => {
        const { cookies, userId } = await registerAndLogin();
        
        const category1 = await prisma.category.create({
            data: { name: uniqueCategoryName(), description: 'Item Category' },
        });

        const tradeCategory1 = await prisma.category.create({
            data: { name: uniqueCategoryName(), description: 'Trade Category 1' },
        });

        const tradeCategory2 = await prisma.category.create({
            data: { name: uniqueCategoryName(), description: 'Trade Category 2' },
        });

        const createRes = await request(app)
            .post('/api/v1/listings')
            .set('Cookie', cookies)
            .send({
                title: 'Trading Card',
                description: 'Looking to trade',
                price: 50,
                categoryIds: [category1.id],
                tradeCategoryIds: [tradeCategory1.id, tradeCategory2.id],
                listingType: 'ITEM',
                isTradeable: true,
            })
            .expect(201);

        const listingId = Number(createRes.body.id);
        const getRes = await request(app)
            .get(`/api/v1/listings/${listingId}`)
            .set('Cookie', cookies)
            .expect(200);

        expect(getRes.body).toHaveProperty('tradePreferences');
        expect(Array.isArray(getRes.body.tradePreferences)).toBe(true);
        expect(getRes.body.tradePreferences.length).toBe(2);
        
        const ids = getRes.body.tradePreferences.map((t: any) => t.id);
        expect(ids).toContain(tradeCategory1.id);
        expect(ids).toContain(tradeCategory2.id);

        const listing = await prisma.listing.findUnique({
            where: { id: listingId },
            include: { listingTradeCategories: true },
        });
        expect(listing!.listingTradeCategories.length).toBe(2);
    });

    test('GET /api/v1/listings -> 200 + includes images array', async () => {
        const owner = await registerAndLogin();
        const other = await registerAndLogin();
        const { listingId } = await createListing(owner.cookies);

        const feedRes = await request(app)
            .get('/api/v1/listings')
            .set('Cookie', other.cookies)
            .expect(200);

        expect(feedRes.body).toHaveProperty('content');
        expect(Array.isArray(feedRes.body.content)).toBe(true);
        expect(feedRes.body.content.length).toBeGreaterThan(0);
        
        const item = feedRes.body.content.find((i: any) => i.id === listingId);
        expect(item).toBeDefined();
        expect(item).toHaveProperty('images');
        expect(Array.isArray(item.images)).toBe(true);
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

    test('PUT /api/v1/listings/:listingId -> 200 + updates listing (owner only)', async () => {
        const { cookies, userId } = await registerAndLogin();
        const { listingId } = await createListing(cookies);

        const res = await request(app)
            .put(`/api/v1/listings/${listingId}`)
            .set('Cookie', cookies)
            .send({
                title: 'Updated Title',
                price: '250',
                isTradeable: false,
            })
            .expect(200);

        expect(res.body).toMatchObject({
            id: listingId,
            userId,
            title: 'Updated Title',
            price: '250',
            isTradeable: false,
        });

        const listing = await prisma.listing.findUnique({ where: { id: listingId } });
        expect(listing).not.toBeNull();
        expect(listing!.title).toBe('Updated Title');
        expect(listing!.price).toBe('250');
        expect(listing!.isTradable).toBe(false);
    });

    test('PUT /api/v1/listings/:listingId by non-owner -> 403', async () => {
        const owner = await registerAndLogin();
        const other = await registerAndLogin();
        const { listingId } = await createListing(owner.cookies);

        await request(app)
            .put(`/api/v1/listings/${listingId}`)
            .set('Cookie', other.cookies)
            .send({ title: 'Hacked' })
            .expect(403);
    });

    test('DELETE /api/v1/listings/:listingId -> 204 + hard-deletes listing', async () => {
        const { cookies, userId } = await registerAndLogin();
        const { listingId } = await createListing(cookies);

        await request(app)
            .delete(`/api/v1/listings/${listingId}`)
            .set('Cookie', cookies)
            .expect(204);

        const listing = await prisma.listing.findUnique({ where: { id: listingId } });
        expect(listing).toBeNull();
    });

    test('DELETE /api/v1/listings/:listingId by non-owner -> 403', async () => {
        const owner = await registerAndLogin();
        const other = await registerAndLogin();
        const { listingId } = await createListing(owner.cookies);

        await request(app)
            .delete(`/api/v1/listings/${listingId}`)
            .set('Cookie', other.cookies)
            .expect(403);
    });
});
