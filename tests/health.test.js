const request = require('supertest');
const app = require('../src/app');

describe('API básica', () => {
  test('GET /api/health retorna status operacional', async () => {
    const response = await request(app).get('/api/health');
    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
  });
});
