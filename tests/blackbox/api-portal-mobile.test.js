const request = require('supertest');
const { createTestApp } = require('../setup');
const { matchBirthDate, normalizeBirthDate } = require('../../scripts/portal-schema');

describe('PORTAL MOBILE & MULTI-ROLE AUTH TESTS', () => {
  test('PM-DOB-01: Format tanggal lahir fleksibel (DD/MM/YYYY, YYYY-MM-DD, DDMMYYYY, DD-MM-YYYY)', () => {
    expect(normalizeBirthDate('15/07/1989')).toBe('15071989');
    expect(matchBirthDate('1989-07-15', '15/07/1989')).toBe(true);
    expect(matchBirthDate('15071989', '15/07/1989')).toBe(true);
    expect(matchBirthDate('15-07-1989', '15/07/1989')).toBe(true);
    expect(matchBirthDate('16/07/1989', '15/07/1989')).toBe(false);
  });

  test('PM-PAGE-01: GET /mobile → 200 + HTML', async () => {
    const app = createTestApp();
    const res = await request(app).get('/mobile');
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/html/);
  });

  test('PM-AUTH-00: GET /api/portal/me tanpa login → 401/302', async () => {
    const app = createTestApp();
    const res = await request(app).get('/api/portal/me');
    expect([302, 401]).toContain(res.status);
  });

  test('PM-ROLE-01: Warga Biasa login pakai NIK + Tanggal Lahir → akses portal warga', async () => {
    const agent = request.agent(createTestApp());
    const login = await agent.post('/api/login').send({ username: '3210041507890061', password: '1989-07-15' });
    expect(login.status).toBe(200);
    expect(login.body.user.role).toBe('warga');

    const me = await agent.get('/api/portal/me');
    expect(me.status).toBe(200);
    expect(me.body.data.effective_role).toBe('warga');
    expect(me.body.data).toHaveProperty('warga');
  });

  test('PM-ROLE-02: Ketua RT login pakai kode/NIK + Tanggal Lahir → akses portal RT', async () => {
    const agent = request.agent(createTestApp());
    const login = await agent.post('/api/login').send({ username: 'rt010', password: '01/01/1980' });
    expect(login.status).toBe(200);
    expect(login.body.user.role).toBe('rt');

    const me = await agent.get('/api/portal/me');
    expect(me.status).toBe(200);
    expect(me.body.data.effective_role).toBe('rt');
    expect(me.body.data.rt).toHaveProperty('statistik');
  });

  test('PM-ROLE-03: Ketua RW login → akses rekap RT dalam RW', async () => {
    const agent = request.agent(createTestApp());
    const login = await agent.post('/api/login').send({ username: 'rw005', password: '01/01/1975' });
    expect(login.status).toBe(200);
    expect(login.body.user.role).toBe('rw');

    const me = await agent.get('/api/portal/me');
    expect(me.status).toBe(200);
    expect(me.body.data.effective_role).toBe('rw');
    expect(Array.isArray(me.body.data.rw.rekap_rt)).toBe(true);
  });

  test('PM-ROLE-04: Perangkat Desa login → akses portal perangkat', async () => {
    const agent = request.agent(createTestApp());
    const login = await agent.post('/api/login').send({ username: 'perangkat', password: 'perangkat123' });
    expect(login.status).toBe(200);
    expect(login.body.user.role).toBe('perangkat');

    const me = await agent.get('/api/portal/me');
    expect(me.status).toBe(200);
    expect(me.body.data.effective_role).toBe('perangkat');
    expect(me.body.data.staff).toHaveProperty('surat_antrean');
  });

  test('PM-ROLE-05: Master Admin login → akses manajemen semua akun (/api/admin/users)', async () => {
    const agent = request.agent(createTestApp());
    const login = await agent.post('/api/login').send({ username: 'admin', password: 'admin123' });
    expect(login.status).toBe(200);
    expect(login.body.user.role).toBe('admin');

    const me = await agent.get('/api/portal/me');
    expect(me.status).toBe(200);
    expect(me.body.data.effective_role).toBe('admin');
    expect(me.body.data.staff.users.length).toBeGreaterThanOrEqual(5);

    const users = await agent.get('/api/admin/users');
    expect(users.status).toBe(200);
    expect(Array.isArray(users.body.data)).toBe(true);
  });

  test('PM-ROLE-06: Warga Luar Desa login & ajukan pindah masuk (PMD--*)', async () => {
    const agent = request.agent(createTestApp());
    const login = await agent.post('/api/login').send({ username: '3209010101950001', password: '01/01/1995' });
    expect(login.status).toBe(200);
    expect(login.body.user.role).toBe('warga_luar');

    const submit = await agent.post('/api/pindah-masuk').send({
      asal_daerah: 'Kota Cirebon, Jawa Barat',
      tujuan_dusun: 'Blok Rabu',
      tujuan_rw: '005',
      tujuan_rt: '010',
      no_skpwni: 'SKPWNI/3209/2026/0099',
      jumlah_pengikut: 2,
      alasan: 'Pindah domisili kerja & keluarga'
    });
    expect(submit.status).toBe(200);
    expect(submit.body.data.kode).toMatch(/^PMD--/);

    const me = await agent.get('/api/portal/me');
    expect(me.status).toBe(200);
    expect(me.body.data.effective_role).toBe('warga_luar');
    expect(me.body.data.warga_luar.permohonan_saya.length).toBeGreaterThanOrEqual(1);
  });
});
