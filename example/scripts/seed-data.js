const { PrismaClient } = require('../node_modules/@example-core/database/dist/generated/prisma-client');

async function seedDatabase(url, name) {
  const prisma = new PrismaClient({
    datasources: {
      db: { url }
    }
  });

  try {
    console.log(`🌱 ${name} 데이터베이스 샘플 데이터 생성 시작...`);

    // 기존 데이터 삭제
    await prisma.j2tMember.deleteMany();

    // 샘플 회원 데이터 생성
    const sampleMembers = [
      {
        memId: 'user001',
        memNickname: '홍길동',
        memEmail: 'hong@example.com',
        memDropYN: 'N',
        memGrade: 'J',
        memRegDate: new Date('2024-01-15'),
        memUdtDate: new Date('2024-01-15'),
      },
      {
        memId: 'user002', 
        memNickname: '김철수',
        memEmail: 'kim@example.com',
        memDropYN: 'N',
        memGrade: 'S',
        memRegDate: new Date('2024-02-20'),
        memUdtDate: new Date('2024-02-20'),
      },
      {
        memId: 'user003',
        memNickname: '이영희',
        memEmail: 'lee@example.com', 
        memDropYN: 'Y',
        memGrade: 'J',
        memRegDate: new Date('2024-03-10'),
        memUdtDate: new Date('2024-03-15'),
        memDropDate: new Date('2024-03-15'),
      },
      {
        memId: 'user004',
        memNickname: '박민수',
        memEmail: 'park@example.com',
        memDropYN: 'N', 
        memGrade: 'J',
        memRegDate: new Date(),
        memUdtDate: new Date(),
      },
      {
        memId: 'user005',
        memNickname: '최지영',
        memEmail: 'choi@example.com',
        memDropYN: 'N',
        memGrade: 'S', 
        memRegDate: new Date(),
        memUdtDate: new Date(),
      }
    ];

    for (const member of sampleMembers) {
      await prisma.j2tMember.create({ data: member });
      console.log(`✅ ${name} 회원 생성: ${member.memNickname} (${member.memId})`);
    }

    console.log(`🎉 ${name} 샘플 데이터 생성 완료!`);
    return sampleMembers.length;

  } catch (error) {
    console.error(`❌ ${name} 샘플 데이터 생성 실패:`, error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

async function seedAllDatabases() {
  try {
    const writerUrl = 'mysql://example_user:example_password@localhost:3306/example_db';
    const readerUrl = 'mysql://example_user:example_password@localhost:3307/example_db';

    const writerCount = await seedDatabase(writerUrl, 'Writer');
    const readerCount = await seedDatabase(readerUrl, 'Reader');

    console.log('\n🎊 모든 데이터베이스 샘플 데이터 생성 완료!');
    console.log(`📊 Writer: ${writerCount}명, Reader: ${readerCount}명의 회원 데이터가 생성되었습니다.`);
  } catch (error) {
    console.error('❌ 데이터베이스 시드 실패:', error);
    process.exit(1);
  }
}

seedAllDatabases();
