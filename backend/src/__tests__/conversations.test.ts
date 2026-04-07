import request from 'supertest';
import { app } from '../index';
import prisma from '../utils/prisma';

const uniqueEmail = () => `conv_${Date.now()}_${Math.random().toString(16).slice(2)}@lehigh.edu`;

describe('Conversations + unread counts', () => {
  afterAll(async () => {
    await prisma.$disconnect();
  });

  test('Create conversation, send message, unread-count + mark-read flow', async () => {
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
    }).expect(200);
    const pendingA = await prisma.pendingUser.findUnique({ where: { email: emailA } });
    const regA = await request(app).post('/api/v1/auth/verify-email').send({ email: emailA, verificationCode: pendingA?.verificationCode });
    expect(regA.status).toBe(201);

    await request(app).post('/api/v1/auth/register').send({
      email: emailB,
      password,
      firstName: 'Bob',
      lastName: 'Receiver',
      university: 'Lehigh',
      graduationYear: 2027,
      phoneNumber: '+1222222222',
    }).expect(200);
    const pendingB = await prisma.pendingUser.findUnique({ where: { email: emailB } });
    const regB = await request(app).post('/api/v1/auth/verify-email').send({ email: emailB, verificationCode: pendingB?.verificationCode });
    expect(regB.status).toBe(201);

    const userBId = regB.body.userId as number;
    expect(typeof userBId).toBe('number');

    const loginA = await request(app).post('/api/v1/auth/login').send({ email: emailA, password });
    expect(loginA.status).toBe(200);
    const cookiesA = loginA.headers['set-cookie'];

    const loginB = await request(app).post('/api/v1/auth/login').send({ email: emailB, password });
    expect(loginB.status).toBe(200);
    const cookiesB = loginB.headers['set-cookie'];

    const convRes = await request(app)
      .post('/api/v1/conversations')
      .set('Cookie', cookiesA)
      .send({ otherUserId: userBId });

    expect(convRes.status).toBe(201);
    expect(convRes.body).toHaveProperty('id');
    expect(convRes.body).toHaveProperty('otherUser');

    const conversationId = convRes.body.id as number;

    const sendRes = await request(app)
      .post(`/api/v1/conversations/${conversationId}/messages`)
      .set('Cookie', cookiesA)
      .send({ content: 'Is this still available?' });

    expect(sendRes.status).toBe(201);
    expect(sendRes.body).toMatchObject({ conversationId, content: 'Is this still available?', isRead: false });

    const unread1 = await request(app).get('/api/v1/messages/unread-count').set('Cookie', cookiesB);
    expect(unread1.status).toBe(200);
    expect(unread1.body.unreadCount).toBeGreaterThanOrEqual(1);

    const listB = await request(app).get('/api/v1/conversations').set('Cookie', cookiesB);
    expect(listB.status).toBe(200);
    expect(Array.isArray(listB.body.content)).toBe(true);
    expect(typeof listB.body.totalUnreadCount).toBe('number');

    const hit = listB.body.content.find((c: any) => c.id === conversationId);
    expect(hit).toBeDefined();
    expect(hit.lastMessage).toBe('Is this still available?');
    expect(hit.unreadCount).toBeGreaterThanOrEqual(1);

    const mark = await request(app)
      .patch(`/api/v1/conversations/${conversationId}/mark-read`)
      .set('Cookie', cookiesB);
    expect(mark.status).toBe(200);
    expect(typeof mark.body.markedCount).toBe('number');

    const unread2 = await request(app).get('/api/v1/messages/unread-count').set('Cookie', cookiesB);
    expect(unread2.status).toBe(200);
    expect(unread2.body.unreadCount).toBe(0);

    const msgs = await request(app)
      .get(`/api/v1/conversations/${conversationId}/messages`)
      .set('Cookie', cookiesB);

    expect(msgs.status).toBe(200);
    expect(Array.isArray(msgs.body.content)).toBe(true);
    expect(msgs.body.content.length).toBeGreaterThanOrEqual(1);
    expect(msgs.body.content[0]).toHaveProperty('senderName');
  });
});
