import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import { createApp } from '../src/app.js';
import { contactEmail } from '../src/emailTemplate.js';
const email = 'admin@example.com',
  password = 'test-pass-123';
function setup({ fail = false, assetUploader, env: overrides = {} } = {}) {
  const state = { messages: [], profile: null, projects: [] };
  const query = (arr) => ({
    sort() {
      return this;
    },
    limit() {
      return Promise.resolve(arr);
    },
    then(resolve, reject) {
      return Promise.resolve(arr).then(resolve, reject);
    },
  });
  const models = {
    Message: {
      async create(x) {
        const m = {
          ...x,
          _id: '507f1f77bcf86cd799439011',
          delivery: 'pending',
          read: false,
          starred: false,
          archived: false,
        };
        state.messages.push(m);
        return m;
      },
      async updateOne(q, u) {
        Object.assign(
          state.messages.find((m) => m._id === q._id),
          u.$set,
        );
      },
      find() {
        return query(state.messages);
      },
      async findByIdAndUpdate(id, u) {
        const m = state.messages.find((x) => x._id === id);
        return m ? Object.assign(m, u.$set) : null;
      },
      async findByIdAndDelete(id) {
        const i = state.messages.findIndex((x) => x._id === id);
        return i >= 0 ? state.messages.splice(i, 1)[0] : null;
      },
      async findOneAndUpdate(q, u) {
        const m = state.messages.find((x) => x._id === q._id && x.delivery === q.delivery);
        return m ? Object.assign(m, u.$set) : null;
      },
    },
    Project: {
      find() {
        return query(state.projects);
      },
      async create(p) {
        const x = { ...p, _id: '507f1f77bcf86cd799439012' };
        state.projects.push(x);
        return x;
      },
      async findByIdAndUpdate(id, u) {
        const x = state.projects.find((p) => p._id === id);
        return x ? Object.assign(x, u.$set) : null;
      },
      async findByIdAndDelete(id) {
        const i = state.projects.findIndex((p) => p._id === id);
        return i >= 0 ? state.projects.splice(i, 1)[0] : null;
      },
    },
    Profile: {
      async findOne() {
        return state.profile;
      },
      async findOneAndUpdate(q, u) {
        state.profile = u.$set;
        return state.profile;
      },
    },
  };
  const env = {
    ADMIN_EMAIL: email,
    ADMIN_PASSWORD_HASH: bcrypt.hashSync(password, 4),
    JWT_SECRET: 'test-only-secret-at-least-thirty-two-characters',
    FRONTEND_ORIGIN: 'http://localhost:5173',
    ...overrides,
  };
  const app = createApp({
    env,
    models,
    assetUploader,
    mailer: async () => {
      if (fail) throw Error('provider unavailable');
      return 'email-id';
    },
  });
  return { app, state };
}
const contact = {
  name: 'Visitor',
  email: 'visitor@example.com',
  subject: 'Hello',
  message: 'I would like to discuss a project.',
};
const proxySecret = 'test-proxy-secret-at-least-32-characters';
const splitEnv = { API_ONLY: 'true', API_PROXY_SECRET: proxySecret, NODE_ENV: 'production', FRONTEND_ORIGIN: 'https://portfolio.pages.dev' };

test('split hosting permits health but rejects untrusted direct API access', async () => {
  assert.throws(() => createApp({ env: { API_ONLY: 'true' } }), /API_PROXY_SECRET/);
  const { app } = setup({ env: splitEnv });
  await request(app).get('/api/health').expect(200);
  await request(app).get('/api/profile').expect(403);
  await request(app).post('/api/contact').set('x-portfolio-proxy-secret', 'wrong').send(contact).expect(403);
  await request(app).get('/api/profile').set('x-portfolio-proxy-secret', proxySecret).expect('Cache-Control', 'no-store').expect(200);
  await request(app).get('/api/admin/messages').set('x-portfolio-proxy-secret', proxySecret).expect(401);
  await request(app).post('/api/contact').set('x-portfolio-proxy-secret', proxySecret).set('Origin', 'https://untrusted.example').send(contact).expect(403);
  await request(app).get('/projects').expect(404);
});

test('split hosting preserves secure admin cookie and logout', async () => {
  const { app } = setup({ env: splitEnv });
  const login = await request(app).post('/api/admin/login').set('x-portfolio-proxy-secret', proxySecret).set('Origin', splitEnv.FRONTEND_ORIGIN).send({ email, password }).expect(200);
  const cookie = login.headers['set-cookie'][0];
  for (const part of [/HttpOnly/i, /Secure/i, /SameSite=Lax/i, /Path=\/api/i]) assert.match(cookie, part);
  await request(app).get('/api/admin/session').set('x-portfolio-proxy-secret', proxySecret).set('Cookie', cookie.split(';')[0]).expect(200);
  const logout = await request(app).post('/api/admin/logout').set('x-portfolio-proxy-secret', proxySecret).set('Cookie', cookie.split(';')[0]).set('Origin', splitEnv.FRONTEND_ORIGIN).send({}).expect(200);
  assert.match(logout.headers['set-cookie'][0], /Expires=/i);
});

test('authenticated proxy retains per-visitor rate limits', async () => {
  const { app } = setup({ env: splitEnv });
  const send = (ip) => request(app).post('/api/contact').set('x-portfolio-proxy-secret', proxySecret).set('x-portfolio-client-ip', ip).send(contact);
  for (let i = 0; i < 5; i++) await send('192.0.2.10').expect(201);
  await send('192.0.2.10').expect(429);
  await send('192.0.2.11').expect(201);
});
test('contact is stored and notification is marked sent', async () => {
  const { app, state } = setup();
  const r = await request(app).post('/api/contact').send(contact).expect(201);
  assert.equal(r.body.delivery, 'sent');
  assert.equal(state.messages.length, 1);
  assert.equal(state.messages[0].resendId, 'email-id');
});
test('contact remains stored when email fails', async () => {
  const { app, state } = setup({ fail: true });
  const r = await request(app).post('/api/contact').send(contact).expect(201);
  assert.equal(r.body.delivery, 'failed');
  assert.equal(state.messages[0].message, contact.message);
});
test('validation and honeypot reject or ignore spam', async () => {
  const { app, state } = setup();
  await request(app)
    .post('/api/contact')
    .send({ ...contact, email: 'bad' })
    .expect(400);
  await request(app)
    .post('/api/contact')
    .send({ ...contact, website: 'spam' })
    .expect(202);
  assert.equal(state.messages.length, 0);
});
test('admin API rejects anonymous and incorrect credentials', async () => {
  const { app } = setup();
  await request(app).get('/api/admin/messages').expect(401);
  await request(app).post('/api/admin/login').send({ email, password: 'wrong' }).expect(401);
});
test('admin login, update inbox, delete and logout', async () => {
  const { app, state } = setup();
  await request(app).post('/api/contact').send(contact).expect(201);
  const agent = request.agent(app);
  const login = await agent.post('/api/admin/login').send({ email, password }).expect(200);
  assert.match(login.headers['set-cookie'][0], /HttpOnly/i);
  await agent.get('/api/admin/session').expect(200);
  const list = await agent.get('/api/admin/messages').expect(200);
  assert.equal(list.body.length, 1);
  const id = list.body[0]._id;
  await agent
    .patch('/api/admin/messages/' + id)
    .send({ read: true, starred: true })
    .expect(200);
  assert.equal(state.messages[0].starred, true);
  await agent
    .delete('/api/admin/messages/' + id)
    .send({})
    .expect(200);
  assert.equal(state.messages.length, 0);
  await agent.post('/api/admin/logout').send({}).expect(200);
  await agent.get('/api/admin/messages').expect(401);
});
test('cross-origin mutation is forbidden', async () => {
  const { app } = setup();
  await request(app)
    .post('/api/contact')
    .set('Origin', 'https://untrusted.example')
    .send(contact)
    .expect(403);
});
test('project CRUD is admin-only and validates links', async () => {
  const { app } = setup();
  const p = {
    slug: 'test-project',
    title: 'Test Project',
    category: 'Full Stack',
    description: 'Demo',
    stack: ['React'],
    details: 'Details',
    features: [],
    github: '',
    demo: '',
    image: '',
    featured: false,
  };
  await request(app).post('/api/admin/projects').send(p).expect(401);
  const agent = request.agent(app);
  await agent.post('/api/admin/login').send({ email, password }).expect(200);
  await agent
    .post('/api/admin/projects')
    .send({ ...p, github: 'javascript:alert(1)' })
    .expect(400);
  const x = await agent.post('/api/admin/projects').send(p).expect(201);
  await agent
    .put('/api/admin/projects/' + x.body._id)
    .send({ ...p, title: 'Updated' })
    .expect(200);
  const j = await agent.get('/api/projects').expect(200);
  assert.equal(j.body[0].title, 'Updated');
  await agent
    .delete('/api/admin/projects/' + x.body._id)
    .send({})
    .expect(200);
});
test('profile can be edited only after login', async () => {
  const { app } = setup();
  const p = (await request(app).get('/api/profile').expect(200)).body;
  await request(app).put('/api/admin/profile').send(p).expect(401);
  const agent = request.agent(app);
  await agent.post('/api/admin/login').send({ email, password }).expect(200);
  await agent
    .put('/api/admin/profile')
    .send({ ...p, role: 'Software Developer' })
    .expect(200);
  assert.equal(
    (await request(app).get('/api/profile').expect(200)).body.role,
    'Software Developer',
  );
});

test('email HTML escapes visitor text and provides reply link', () => {
  const result = contactEmail({
    ...contact,
    name: '<script>',
    message: '<img src=x>\nHello & goodbye',
  });
  assert.ok(result.html.includes('&lt;script&gt;'));
  assert.ok(result.html.includes('&lt;img src=x&gt;<br>Hello &amp; goodbye'));
  assert.ok(!result.html.includes('<script>'));
  assert.ok(result.html.includes('mailto:visitor@example.com'));
});
test('upload endpoints require JWT and reject invalid file signatures', async () => {
  const calls = [];
  const { app } = setup({
    assetUploader: async (kind, file) => {
      calls.push(kind);
      return {
        url: 'https://res.cloudinary.com/test/image/upload/portfolio/screenshots/1234.png',
        publicId: 'portfolio/screenshots/1234',
        resourceType: 'image',
        originalName: file.originalname,
      };
    },
  });
  const png = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10, 0]);
  await request(app)
    .post('/api/admin/assets/screenshots')
    .attach('file', png, { filename: 'test.png', contentType: 'image/png' })
    .expect(401);
  const agent = request.agent(app);
  await agent.post('/api/admin/login').send({ email, password }).expect(200);
  await agent
    .post('/api/admin/assets/screenshots')
    .attach('file', Buffer.from('bad'), { filename: 'test.png', contentType: 'image/png' })
    .expect(400);
  await agent
    .post('/api/admin/assets/screenshots')
    .set('Origin', 'https://untrusted.example')
    .attach('file', png, { filename: 'test.png', contentType: 'image/png' })
    .expect(403);
  await agent
    .post('/api/admin/assets/screenshots')
    .attach('file', png, { filename: 'test.png', contentType: 'image/png' })
    .expect(201);
  assert.deepEqual(calls, ['screenshots']);
});
test('persist screenshot metadata, company logo and PDF resume', async () => {
  const { app } = setup();
  const agent = request.agent(app);
  await agent.post('/api/admin/login').send({ email, password }).expect(200);
  const asset = (kind, type, extension) => ({
    url:
      'https://res.cloudinary.com/test/' + type + '/upload/portfolio/' + kind + '/abcd' + extension,
    publicId: 'portfolio/' + kind + '/abcd' + (type === 'raw' ? extension : ''),
    resourceType: type,
    originalName: 'test' + extension,
  });
  const screenshot = asset('screenshots', 'image', '.png');
  const p = {
    slug: 'new-project',
    title: 'Test Project',
    category: 'Full Stack',
    description: 'Demo',
    stack: ['React'],
    details: 'Details',
    features: [],
    github: '',
    demo: '',
    image: '',
    images: [screenshot],
    featured: false,
  };
  await agent.post('/api/admin/projects').send(p).expect(201);
  assert.deepEqual((await request(app).get('/api/projects')).body[0].images, [screenshot]);
  const profile = (await request(app).get('/api/profile')).body;
  profile.resumeAsset = asset('resume', 'raw', '.pdf');
  profile.resumeUrl = profile.resumeAsset.url;
  profile.experience[0].logo = asset('logos', 'image', '.png');
  await agent.put('/api/admin/profile').send(profile).expect(200);
  assert.equal((await request(app).get('/api/profile')).body.resumeAsset.url, profile.resumeUrl);
  await request(app).delete('/api/admin/projects/507f1f77bcf86cd799439012').send({}).expect(401);
  await request(app)
    .patch('/api/admin/messages/507f1f77bcf86cd799439011')
    .send({ read: true })
    .expect(401);
});

test('CSP permits only the configured weather-provider origins alongside the portfolio API', async () => {
  const { app } = setup();
  const res = await request(app).get('/api/health').expect(200);
  assert.match(
    res.headers['content-security-policy'],
    /connect-src 'self' https:\/\/api\.open-meteo\.com https:\/\/api\.bigdatacloud\.net(?:;|$)/,
  );
});
