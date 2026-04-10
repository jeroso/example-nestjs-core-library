import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { DatabaseService, DatabaseReaderService, PrismaClient } from '@example-core/database';
import { LoggerService } from '@example-core/logger';
import { Cacheable, CacheEvict } from '@example-core/cache';

import { CreateMemberDto } from './dto/create-member.dto';
import { UpdateMemberDto } from './dto/update-member.dto';

@Injectable()
export class MembersService {
  private readonly writer: PrismaClient;
  private readonly reader: PrismaClient;

  constructor(
    private readonly database: DatabaseService,
    private readonly databaseReader: DatabaseReaderService,
    private readonly logger: LoggerService,
  ) {
    this.logger.setContext('MembersService');
    this.writer = this.database.getClient() as PrismaClient;
    this.reader = (this.databaseReader?.getClient() ?? this.writer) as PrismaClient;
  }

  @Cacheable({
    key: 'members:all',
    ttl: 300,
  })
  async findAll(limit: number = 10) {
    this.logger.debug(`전체 회원 조회 (limit: ${limit})`);

    const members = await this.reader.j2tMember.findMany({
      take: limit,
      select: {
        idx: true,
        memId: true,
        memNickname: true,
        memEmail: true,
        memDropYN: true,
        memGrade: true,
        memRegDate: true,
        memUdtDate: true,
      },
      orderBy: {
        memRegDate: 'desc',
      },
    });

    return {
      data: members,
      count: members.length,
      limit,
    };
  }

  @Cacheable({
    key: (args: any[]) => `member:${args[0]}`,
    ttl: 600,
  })
  async findOne(memId: string) {
    this.logger.debug(`회원 조회: ${memId}`);

    const member = await this.reader.j2tMember.findUnique({
      where: { memId },
      select: {
        idx: true,
        memId: true,
        memNickname: true,
        memEmail: true,
        memDropYN: true,
        memGrade: true,
        memRegDate: true,
        memUdtDate: true,
        memDropDate: true,
      },
    });

    if (!member) {
      throw new NotFoundException(`회원을 찾을 수 없습니다: ${memId}`);
    }

    return member;
  }

  @CacheEvict({ key: 'members:*' })
  async create(createMemberDto: CreateMemberDto) {
    this.logger.debug(`새 회원 생성: ${createMemberDto.memId}`);

    // 중복 체크
    const existingMember = await this.reader.j2tMember.findUnique({
      where: { memId: createMemberDto.memId },
    });

    if (existingMember) {
      throw new ConflictException(`이미 존재하는 회원 ID입니다: ${createMemberDto.memId}`);
    }

    const newMember = await this.writer.j2tMember.create({
      data: {
        memId: createMemberDto.memId,
        memNickname: createMemberDto.memNickname || '',
        memEmail: createMemberDto.memEmail,
        memDropYN: 'N',
        memGrade: 'J',
        memRegDate: new Date(),
        memUdtDate: new Date(),
      },
      select: {
        idx: true,
        memId: true,
        memNickname: true,
        memEmail: true,
        memDropYN: true,
        memGrade: true,
        memRegDate: true,
        memUdtDate: true,
      },
    });

    this.logger.info(`새 회원 생성 완료: ${newMember.memId}`);
    return newMember;
  }

  @CacheEvict({ key: 'members:*' })
  async update(memId: string, updateMemberDto: UpdateMemberDto) {
    this.logger.debug(`회원 정보 수정: ${memId}`);

    // 존재 여부 확인
    await this.findOne(memId);

    const updatedMember = await this.writer.j2tMember.update({
      where: { memId },
      data: {
        ...updateMemberDto,
        memUdtDate: new Date(),
      },
      select: {
        idx: true,
        memId: true,
        memNickname: true,
        memEmail: true,
        memDropYN: true,
        memGrade: true,
        memRegDate: true,
        memUdtDate: true,
      },
    });

    this.logger.info(`회원 정보 수정 완료: ${updatedMember.memId}`);
    return updatedMember;
  }

  @CacheEvict({ key: 'members:*' })
  async remove(memId: string) {
    this.logger.debug(`회원 삭제: ${memId}`);

    // 존재 여부 확인
    await this.findOne(memId);

    // 실제 삭제 대신 탈퇴 처리
    await this.writer.j2tMember.update({
      where: { memId },
      data: {
        memDropYN: 'Y',
        memDropDate: new Date(),
        memUdtDate: new Date(),
      },
    });

    this.logger.info(`회원 탈퇴 처리 완료: ${memId}`);
    return { message: `회원 ${memId}이(가) 탈퇴 처리되었습니다.` };
  }

  @Cacheable({
    key: 'members:stats',
    ttl: 900,
  })
  async getStats() {
    this.logger.debug('회원 통계 조회');

    const [totalMembers, activeMembers, recentMembers] = await Promise.all([
      this.reader.j2tMember.count(),
      this.reader.j2tMember.count({
        where: { memDropYN: 'N' },
      }),
      this.reader.j2tMember.count({
        where: {
          memRegDate: {
            gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), // 30일 전
          },
        },
      }),
    ]);

    return {
      totalMembers,
      activeMembers,
      recentMembers,
      inactiveMembers: totalMembers - activeMembers,
    };
  }
}
