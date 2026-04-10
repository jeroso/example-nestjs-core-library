import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { LoggerModule } from '@example-core/logger';
import { CacheModule } from '@example-core/cache';
import { NaverWorksModule, NaverWorksAuthService } from '@example-core/naver-works';

describe('NaverWorks (e2e)', () => {
  let app: INestApplication;
  let authService: NaverWorksAuthService;

  beforeAll(async () => {
    // 테스트 시작 전 Redis 정리 (이전 테스트의 락/캐시 제거)
    const Redis = require('ioredis');
    const redis = new Redis({
      host: 'localhost',
      port: 6379,
      db: 0,
    });
    await redis.flushdb();
    await redis.quit();

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({
          envFilePath: '.env.local',
          isGlobal: true,
        }),
        LoggerModule.forRoot({
          level: 'info',
        }),
        CacheModule.forRootAsync({
          inject: [ConfigService],
          useFactory: (configService: ConfigService) => ({
            host: configService.get('REDIS_HOST') || 'localhost',
            port: parseInt(configService.get('REDIS_PORT') || '6379'),
            password: configService.get('REDIS_PASSWORD'),
            db: parseInt(configService.get('REDIS_DB') || '0'),
            ttl: parseInt(configService.get('CACHE_TTL') || '300'),
          }),
        }),
        NaverWorksModule.forRootAsync({
          inject: [ConfigService],
          useFactory: (configService: ConfigService) => ({
            clientId: configService.get('NAVER_WORKS_CLIENT_ID')!,
            clientSecret: configService.get('NAVER_WORKS_CLIENT_SECRET')!,
            serviceAccount: configService.get('NAVER_WORKS_SERVICE_ACCOUNT')!,
            privateKey: configService.get('NAVER_WORKS_PRIVATE_KEY')!,
            domainId: parseInt(configService.get('NAVER_WORKS_DOMAIN_ID')!),
            scopes: configService.get('NAVER_WORKS_SCOPES')!.split(','),
          }),
        }),
      ],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();

    authService = moduleFixture.get<NaverWorksAuthService>(NaverWorksAuthService);
  });

  afterAll(async () => {
    await app.close();
  });

  describe('토큰 발급', () => {
    it('Access Token을 성공적으로 발급받아야 함', async () => {
      // 토큰 발급
      const token = await authService.getAccessToken();

      // 검증
      expect(token).toBeDefined();
      expect(typeof token).toBe('string');
      expect(token.length).toBeGreaterThan(0);

      console.log('✓ Access token 발급 성공');
      console.log(`  토큰 길이: ${token.length} characters`);
      console.log(`  토큰 앞부분: ${token.substring(0, 20)}...`);
    }, 30000); // 30초 타임아웃

    it('두 번째 호출 시 캐시된 토큰을 반환해야 함', async () => {
      // 첫 번째 호출
      const token1 = await authService.getAccessToken();

      // 두 번째 호출 (캐시에서 가져와야 함)
      const startTime = Date.now();
      const token2 = await authService.getAccessToken();
      const duration = Date.now() - startTime;

      // 검증
      expect(token1).toBe(token2);
      expect(duration).toBeLessThan(100); // 캐시에서 가져오면 100ms 이내

      console.log('✓ 캐시에서 토큰 조회 성공');
      console.log(`  캐시 히트 소요시간: ${duration}ms`);
    }, 30000);

    it('토큰을 성공적으로 만료시켜야 함', async () => {
      // 토큰 만료
      await expect(authService.revokeToken()).resolves.not.toThrow();

      console.log('✓ 토큰 만료 성공');
    }, 30000);

    it('토큰 만료 후 새 토큰을 발급받아야 함', async () => {
      // 새 토큰 발급
      const newToken = await authService.getAccessToken();

      // 검증
      expect(newToken).toBeDefined();
      expect(typeof newToken).toBe('string');
      expect(newToken.length).toBeGreaterThan(0);

      console.log('✓ 만료 후 새 토큰 발급 성공');
    }, 30000);
  });
});
