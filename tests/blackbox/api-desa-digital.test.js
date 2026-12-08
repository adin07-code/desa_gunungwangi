const request = require('supertest');
const { createTestApp } = require('../setup');

const app = createTestApp();

describe('BLACK BOX TEST: Desa Digital (Potensi, Profil Detail, Layanan Summary, Chatbot)', () => {
  test('DD-PAGE-01: GET /potensi → 200 + HTML', async () => {
    const res = await request(app).get('/potensi');
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/html/);
  });

  test('DD-API-01: GET /api/potensi → struktur ringkasan, potensi[], wa_center', async () => {
    const res = await request(app).get('/api/potensi');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('success');
    expect(Array.isArray(res.body.data.potensi)).toBe(true);
    expect(res.body.data.potensi.length).toBeGreaterThanOrEqual(4);
    expect(res.body.data.wa_center).toHaveProperty('nomor');
  });

  test('DD-API-02: GET /api/profil-desa → identitas, batas_wilayah, pembagian_wilayah, sarana_prasarana', async () => {
    const res = await request(app).get('/api/profil-desa');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('success');
    expect(res.body.data.identitas.nama).toBe('Desa Gunungwangi');
    expect(res.body.data.batas_wilayah).toHaveProperty('utara');
    expect(res.body.data.pembagian_wilayah.length).toBe(6);
    expect(res.body.data.sarana_prasarana.length).toBeGreaterThanOrEqual(4);
  });

  test('DD-API-03: GET /api/layanan/summary → metrik surat, penduduk, bank_sampah, katalog_surat', async () => {
    const res = await request(app).get('/api/layanan/summary');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('success');
    expect(res.body.data).toHaveProperty('surat');
    expect(res.body.data).toHaveProperty('katalog_surat');
    expect(res.body.data.katalog_surat.length).toBeGreaterThanOrEqual(5);
  });

  test('DD-BOT-01: POST /api/chatbot pesan kosong → 400', async () => {
    const res = await request(app).post('/api/chatbot').send({ message: '' });
    expect(res.status).toBe(400);
  });

  test('DD-BOT-02: POST /api/chatbot intent syarat surat → reply + link /surat', async () => {
    const res = await request(app).post('/api/chatbot').send({ message: 'Syarat buat surat domisili' });
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('success');
    expect(res.body.data.intent).toBe('layanan_surat');
    expect(res.body.data.links.some(l => l.url === '/surat')).toBe(true);
  });

  test('DD-BOT-03: POST /api/chatbot intent potensi desa → reply + link /potensi', async () => {
    const res = await request(app).post('/api/chatbot').send({ message: 'Apa saja potensi kopi dan wisata desa?' });
    expect(res.status).toBe(200);
    expect(res.body.data.intent).toBe('potensi_desa');
    expect(res.body.data.links.some(l => l.url === '/potensi')).toBe(true);
  });

  test('DD-BOT-04: POST /api/chatbot intent penduduk → live statistik', async () => {
    const res = await request(app).post('/api/chatbot').send({ message: 'Berapa jumlah penduduk desa?' });
    expect(res.status).toBe(200);
    expect(res.body.data.intent).toBe('penduduk');
    expect(res.body.data.reply).toContain('Total Penduduk Terdata');
  });

  test('DD-SURAT-01: PUT /api/surat/:id/status tanpa login → ditolak', async () => {
    const res = await request(app).put('/api/surat/SRT--1/status').send({ status: 'Diproses' });
    expect([302, 401, 403]).toContain(res.status);
  });
});
