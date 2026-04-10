import { Test, TestingModule } from '@nestjs/testing';
import { HttpModule, HttpService } from '@nestjs/axios';
import { CACHE_SERVICE } from '@example-core/cache';
import * as fs from 'fs';
import * as path from 'path';

import { NaverWorksBotService } from './naver-works-bot.service';
import { NaverWorksAuthService } from '../auth';
import { NaverWorksModuleOptions } from '../interfaces';
import { NAVER_WORKS_MODULE_OPTIONS } from '../constants';

/**
 * 네이버웍스 봇 E2E 테스트
 *
 * example/.env.local 의 NAVER_WORKS_* 설정을 사용합니다.
 *
 * 실행 방법:
 *   # 인증만 테스트
 *   pnpm --filter @example-core/naver-works test -- --testPathPattern="bot.e2e"
 *
 *   # 메시지 전송까지 테스트
 *   NAVER_WORKS_TEST_USER=user@example.com \
 *   pnpm --filter @example-core/naver-works test -- --testPathPattern="bot.e2e"
 */

// ── .env.local 파싱 ─────────────────────────────────────
function loadEnvFile(filePath: string): Record<string, string> {
  if (!fs.existsSync(filePath)) return {};

  const content = fs.readFileSync(filePath, 'utf8');
  const env: Record<string, string> = {};
  let currentKey = '';
  let currentValue = '';
  let inMultiline = false;

  for (const line of content.split('\n')) {
    if (inMultiline) {
      currentValue += '\n' + line;
      if (line.includes('"')) {
        env[currentKey] = currentValue.replace(/^"|"$/g, '');
        inMultiline = false;
      }
      continue;
    }

    const match = line.match(/^([A-Z_][A-Z0-9_]*)=(.*)/);
    if (!match) continue;

    currentKey = match[1];
    currentValue = match[2];

    if (currentValue.startsWith('"') && !currentValue.endsWith('"')) {
      inMultiline = true;
      continue;
    }

    env[currentKey] = currentValue.replace(/^"|"$/g, '');
  }

  return env;
}

const envPath = path.resolve(__dirname, '../../../../example/.env.local');
const envVars = loadEnvFile(envPath);

// 환경변수 > .env.local (환경변수 우선)
const envOr = (key: string) => process.env[key] || envVars[key];

const CLIENT_ID = envOr('NAVER_WORKS_CLIENT_ID');
const CLIENT_SECRET = envOr('NAVER_WORKS_CLIENT_SECRET');
const SERVICE_ACCOUNT = envOr('NAVER_WORKS_SERVICE_ACCOUNT');
const PRIVATE_KEY = envOr('NAVER_WORKS_PRIVATE_KEY');
const DOMAIN_ID = envOr('NAVER_WORKS_DOMAIN_ID');
const SCOPES = envOr('NAVER_WORKS_SCOPES');
const TEST_USER = process.env.NAVER_WORKS_TEST_USER;
const BOT_ID = parseInt(envOr('NAVER_WORKS_DEV_ALERT_BOT_ID') || '0');

const HAS_CONFIG = !!(CLIENT_ID && PRIVATE_KEY && BOT_ID);

// ── 인메모리 캐시 (Redis 대체) ──────────────────────────
const cache = new Map<string, { value: any; expiresAt: number }>();

const mockCacheService = {
  get: async <T>(key: string): Promise<T | null> => {
    const entry = cache.get(key);
    if (!entry || Date.now() > entry.expiresAt) {
      cache.delete(key);
      return null;
    }
    return entry.value as T;
  },
  set: async (key: string, value: any, opts?: { ttl?: number }) => {
    cache.set(key, { value, expiresAt: Date.now() + (opts?.ttl ?? 3600) * 1000 });
  },
  del: async (key: string) => {
    cache.delete(key);
  },
  getClient: async () => ({
    set: async () => 'OK',
    del: async () => 1,
  }),
};

// ── 테스트 ──────────────────────────────────────────────
const describeE2E = HAS_CONFIG ? describe : describe.skip;

describeE2E('NaverWorksBotService (E2E)', () => {
  let module: TestingModule;
  let botService: NaverWorksBotService;
  let _authService: NaverWorksAuthService;
  let options: NaverWorksModuleOptions;

  beforeAll(async () => {
    options = {
      clientId: CLIENT_ID!,
      clientSecret: CLIENT_SECRET!,
      serviceAccount: SERVICE_ACCOUNT!,
      privateKey: PRIVATE_KEY!,
      domainId: parseInt(DOMAIN_ID || '0'),
      scopes: (SCOPES || '').split(','),
    };
    cache.clear();

    module = await Test.createTestingModule({
      imports: [HttpModule],
      providers: [
        { provide: NAVER_WORKS_MODULE_OPTIONS, useValue: options },
        { provide: CACHE_SERVICE, useValue: mockCacheService },
        {
          provide: NaverWorksAuthService,
          useFactory: (http: HttpService, cacheService: any) =>
            new NaverWorksAuthService(http, options, cacheService),
          inject: [HttpService, CACHE_SERVICE],
        },
        {
          provide: NaverWorksBotService,
          useFactory: (http: HttpService, auth: NaverWorksAuthService) =>
            new NaverWorksBotService(http, auth, options),
          inject: [HttpService, NaverWorksAuthService],
        },
      ],
    }).compile();

    botService = module.get(NaverWorksBotService);
    _authService = module.get(NaverWorksAuthService);
  });

  afterAll(async () => {
    if (module) await module.close();
  });

  const describeMessage = TEST_USER ? describe : describe.skip;

  describeMessage('메시지 전송', () => {
    it('사용자에게 텍스트 메시지를 전송한다', async () => {
      const result = await botService.sendMessageToUser(BOT_ID, TEST_USER!, {
        type: 'text',
        text: '안녕하세요! 네이버웍스 API 연동 E2E 테스트 메시지입니다 🤖',
      });

      expect(result).toBeDefined();
      // eslint-disable-next-line no-console
      console.log('메시지 전송 결과:', result);
    }, 30000);
  });

  if (!TEST_USER) {
    it('메시지 전송 테스트는 NAVER_WORKS_TEST_USER 환경변수 필요 → 스킵', () => {
      console.warn('💡 NAVER_WORKS_TEST_USER=user@example.com 설정 후 재실행');
    });
  }
});

if (!HAS_CONFIG) {
  describe('NaverWorksBotService (E2E)', () => {
    it('example/.env.local 설정 없음 → E2E 전체 스킵', () => {
      console.warn(`💡 ${envPath} 에 NAVER_WORKS 설정이 필요합니다`);
    });
  });
}
