import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { LoggerModule } from '@example-core/logger';
import { CacheModule } from '@example-core/cache';
import { NaverWorksModule, NaverWorksBoardService } from '@example-core/naver-works';
import * as path from 'path';

describe('NaverWorks Board API (e2e)', () => {
  let app: INestApplication;
  let boardService: NaverWorksBoardService;

  // 테스트 간 공유할 데이터
  let firstBoardId: string;
  let firstPostId: string;
  let testBoardId: string;
  let testPostId: string;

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
          envFilePath: path.join(__dirname, '..', '.env.local'),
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
          useFactory: (configService: ConfigService) => {
            const clientId = configService.get('NAVER_WORKS_CLIENT_ID');
            const clientSecret = configService.get('NAVER_WORKS_CLIENT_SECRET');
            const serviceAccount = configService.get('NAVER_WORKS_SERVICE_ACCOUNT');
            const privateKey = configService.get('NAVER_WORKS_PRIVATE_KEY');
            const domainId = configService.get('NAVER_WORKS_DOMAIN_ID');
            const scopes = configService.get('NAVER_WORKS_SCOPES');

            if (
              !clientId ||
              !clientSecret ||
              !serviceAccount ||
              !privateKey ||
              !domainId ||
              !scopes
            ) {
              throw new Error(
                'Missing required NAVER WORKS environment variables. ' +
                  'Please ensure .env.local file exists in the example directory with:\n' +
                  '  - NAVER_WORKS_CLIENT_ID\n' +
                  '  - NAVER_WORKS_CLIENT_SECRET\n' +
                  '  - NAVER_WORKS_SERVICE_ACCOUNT\n' +
                  '  - NAVER_WORKS_PRIVATE_KEY\n' +
                  '  - NAVER_WORKS_DOMAIN_ID\n' +
                  '  - NAVER_WORKS_SCOPES',
              );
            }

            return {
              clientId,
              clientSecret,
              serviceAccount,
              privateKey,
              domainId: parseInt(domainId),
              scopes: scopes.split(','),
            };
          },
        }),
      ],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();

    boardService = moduleFixture.get<NaverWorksBoardService>(NaverWorksBoardService);
  });

  afterAll(async () => {
    await app.close();
  });

  describe('게시판 API 통합 테스트', () => {
    it('1. 게시판 목록을 조회하고 첫 번째 boardId를 추출해야 함', async () => {
      // 게시판 목록 조회
      const response = await boardService.getBoards({ role: 'READER', count: 10 });

      // 검증
      expect(response).toBeDefined();
      expect(response.boards).toBeDefined();
      expect(Array.isArray(response.boards)).toBe(true);
      expect(response.boards.length).toBeGreaterThan(0);

      // 첫 번째 게시판 정보 추출
      const firstBoard = response.boards[0];
      expect(firstBoard.boardId).toBeDefined();
      expect(typeof firstBoard.boardId).toBe('string');
      expect(firstBoard.boardName).toBeDefined();

      // 테스트 간 공유
      firstBoardId = firstBoard.boardId;
      testBoardId = firstBoard.boardId;

      console.log('✓ 게시판 목록 조회 성공');
      console.log(`  조회된 게시판 수: ${response.boards.length}`);
      console.log(`  첫 번째 게시판 ID: ${firstBoard.boardId}`);
      console.log(`  첫 번째 게시판 이름: ${firstBoard.boardName}`);

      // boardId가 큰 숫자 형태의 문자열인지 확인 (int64 범위)
      expect(firstBoard.boardId).toMatch(/^\d+$/); // 숫자로만 구성된 문자열
      expect(BigInt(firstBoard.boardId)).toBeGreaterThan(0n);

      // parseInt로 변환 시 정밀도 손실이 발생함을 확인 (이것이 우리가 string을 사용하는 이유)
      const lossy = parseInt(firstBoard.boardId, 10).toString();
      console.log(`  ✓ int64 보존 검증: "${firstBoard.boardId}" vs parseInt: "${lossy}"`);
    }, 30000);

    it('2. 첫 번째 게시판의 게시글 목록을 조회하고 게시글 정보를 추출해야 함', async () => {
      // 이전 테스트에서 boardId를 가져왔는지 확인
      expect(firstBoardId).toBeDefined();

      // 게시글 목록 조회
      const response = await boardService.getPosts(firstBoardId, { count: 10 });

      // 검증
      expect(response).toBeDefined();
      expect(response.posts).toBeDefined();
      expect(Array.isArray(response.posts)).toBe(true);

      console.log('✓ 게시글 목록 조회 성공');
      console.log(`  조회된 게시글 수: ${response.posts.length}`);

      // 게시글이 있는 경우
      if (response.posts.length > 0) {
        const firstPost = response.posts[0];
        expect(firstPost.postId).toBeDefined();
        expect(typeof firstPost.postId).toBe('string');
        expect(firstPost.boardId).toBeDefined();
        expect(typeof firstPost.boardId).toBe('string');
        expect(firstPost.title).toBeDefined();

        // 테스트 간 공유
        firstPostId = firstPost.postId;
        testPostId = firstPost.postId;
        testBoardId = firstPost.boardId;

        console.log(`  첫 번째 게시글 정보:`);
        console.log(`    - boardId: ${firstPost.boardId}`);
        console.log(`    - postId: ${firstPost.postId}`);
        console.log(`    - title: ${firstPost.title}`);
        console.log(`    - readCount: ${firstPost.readCount}`);
        console.log(`    - commentCount: ${firstPost.commentCount}`);
        console.log(`    - fileCount: ${firstPost.fileCount}`);
        console.log(`    - createdTime: ${firstPost.createdTime}`);
        console.log(`    - userName: ${firstPost.userName}`);
        console.log(`    - isMustRead: ${firstPost.isMustRead}`);
        console.log(`    - isUnread: ${firstPost.isUnread}`);

        // ID가 큰 숫자 형태의 문자열인지 확인 (int64 범위)
        expect(firstPost.postId).toMatch(/^\d+$/);
        expect(firstPost.boardId).toMatch(/^\d+$/);
        expect(BigInt(firstPost.postId)).toBeGreaterThan(0n);
        expect(BigInt(firstPost.boardId)).toBeGreaterThan(0n);
      } else {
        console.log('  ⚠ 게시판에 게시글이 없습니다. 다음 테스트를 건너뜁니다.');
      }
    }, 30000);

    it('3. 게시글 상세 정보를 조회하고 데이터가 정확한지 확인해야 함', async () => {
      // 이전 테스트에서 게시글이 있었는지 확인
      if (!firstPostId) {
        console.log('  ⚠ 이전 테스트에서 게시글을 찾지 못했으므로 건너뜁니다.');
        return;
      }

      expect(testBoardId).toBeDefined();
      expect(testPostId).toBeDefined();

      // 게시글 상세 조회
      const post = await boardService.getPost(testBoardId, testPostId);

      // 검증
      expect(post).toBeDefined();
      expect(post.boardId).toBe(testBoardId);
      expect(post.postId).toBe(testPostId);
      expect(post.title).toBeDefined();
      expect(typeof post.title).toBe('string');
      expect(post.body).toBeDefined();
      expect(typeof post.body).toBe('string');
      expect(typeof post.readCount).toBe('number');
      expect(typeof post.commentCount).toBe('number');
      expect(typeof post.fileCount).toBe('number');
      expect(typeof post.enableComment).toBe('boolean');
      expect(post.createdTime).toBeDefined();
      expect(post.userName).toBeDefined();

      console.log('✓ 게시글 상세 조회 성공');
      console.log(`  게시글 상세 정보:`);
      console.log(`    - boardId: ${post.boardId}`);
      console.log(`    - postId: ${post.postId}`);
      console.log(`    - title: ${post.title}`);
      console.log(`    - readCount: ${post.readCount}`);
      console.log(`    - commentCount: ${post.commentCount}`);
      console.log(`    - fileCount: ${post.fileCount}`);
      console.log(`    - enableComment: ${post.enableComment}`);
      console.log(`    - createdTime: ${post.createdTime}`);
      console.log(`    - modifiedTime: ${post.modifiedTime}`);
      console.log(`    - userName: ${post.userName}`);
      console.log(`    - userId: ${post.userId}`);
      console.log(`    - isMustRead: ${post.isMustRead}`);
      console.log(`    - body 길이: ${post.body.length} characters`);
      console.log(`    - body 미리보기: ${post.body.substring(0, 100)}...`);

      // ID 타입 검증 - string으로 보존되어야 함
      expect(typeof post.boardId).toBe('string');
      expect(typeof post.postId).toBe('string');

      // ID가 숫자 형태의 문자열인지 확인 (int64 범위)
      expect(post.boardId).toMatch(/^\d+$/);
      expect(post.postId).toMatch(/^\d+$/);
      expect(BigInt(post.boardId)).toBeGreaterThan(0n);
      expect(BigInt(post.postId)).toBeGreaterThan(0n);

      // int64가 손실 없이 보존되었는지 확인 (BigInt로 비교)
      expect(post.boardId).toBe(testBoardId);
      expect(post.postId).toBe(testPostId);

      console.log('✓ int64 ID가 문자열로 정확하게 보존됨을 확인');
    }, 30000);

    it('4. [보너스] 게시판 상세 정보를 조회해야 함', async () => {
      expect(firstBoardId).toBeDefined();

      // 게시판 상세 조회
      const board = await boardService.getBoard(firstBoardId);

      // 검증
      expect(board).toBeDefined();
      expect(board.boardId).toBe(firstBoardId);
      expect(board.boardName).toBeDefined();
      expect(typeof board.boardName).toBe('string');
      expect(board.createdTime).toBeDefined();
      expect(typeof board.displayOrder).toBe('number');

      console.log('✓ 게시판 상세 조회 성공');
      console.log(`  게시판 상세 정보:`);
      console.log(`    - boardId: ${board.boardId}`);
      console.log(`    - boardName: ${board.boardName}`);
      console.log(`    - description: ${board.description || '(없음)'}`);
      console.log(`    - createdTime: ${board.createdTime}`);
      console.log(`    - modifiedTime: ${board.modifiedTime}`);
      console.log(`    - displayOrder: ${board.displayOrder}`);
      console.log(`    - resourceLocation: ${board.resourceLocation}`);

      // ID 타입 및 정확성 검증 - string으로 보존되어야 함
      expect(typeof board.boardId).toBe('string');
      expect(board.boardId).toMatch(/^\d+$/);
      expect(BigInt(board.boardId)).toBeGreaterThan(0n);
      expect(board.boardId).toBe(firstBoardId); // 조회한 ID가 요청한 ID와 일치
    }, 30000);
  });

  describe('에러 케이스 테스트', () => {
    it('존재하지 않는 게시판 조회 시 에러가 발생해야 함', async () => {
      const invalidBoardId = '9999999999999999999';

      await expect(boardService.getBoard(invalidBoardId)).rejects.toThrow();

      console.log('✓ 존재하지 않는 게시판 조회 시 에러 발생 확인');
    }, 30000);

    it('존재하지 않는 게시글 조회 시 에러가 발생해야 함', async () => {
      expect(firstBoardId).toBeDefined();
      const invalidPostId = '9999999999999999999';

      await expect(boardService.getPost(firstBoardId, invalidPostId)).rejects.toThrow();

      console.log('✓ 존재하지 않는 게시글 조회 시 에러 발생 확인');
    }, 30000);
  });
});
