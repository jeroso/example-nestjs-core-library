import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from './../src/app.module';

describe('AppController (e2e)', () => {
  let app: INestApplication;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('/ (GET)', () => {
    return request(app.getHttpServer())
      .get('/api')
      .expect(200)
      .expect('Hello World! Simple Database Example is running!');
  });

  it('/health (GET)', () => {
    return request(app.getHttpServer())
      .get('/api/health')
      .expect(200)
      .expect((res: any) => {
        expect(res.body).toHaveProperty('status', 'ok');
        expect(res.body).toHaveProperty('timestamp');
        expect(res.body).toHaveProperty('database');
      });
  });

  it('/members (GET)', () => {
    return request(app.getHttpServer())
      .get('/api/members')
      .expect(200)
      .expect((res: any) => {
        expect(res.body).toHaveProperty('data');
        expect(res.body).toHaveProperty('count');
        expect(res.body).toHaveProperty('limit');
        expect(Array.isArray(res.body.data)).toBe(true);
      });
  });

  it('/members/stats/summary (GET)', () => {
    return request(app.getHttpServer())
      .get('/api/members/stats/summary')
      .expect(200)
      .expect((res: any) => {
        expect(res.body).toHaveProperty('totalMembers');
        expect(res.body).toHaveProperty('activeMembers');
        expect(res.body).toHaveProperty('recentMembers');
        expect(res.body).toHaveProperty('inactiveMembers');
      });
  });
});
