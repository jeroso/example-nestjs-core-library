import { Controller, Get, Post, Body, Param, Query, Put, Delete } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam, ApiQuery } from '@nestjs/swagger';

import { MembersService } from './members.service';
import { CreateMemberDto } from './dto/create-member.dto';
import { UpdateMemberDto } from './dto/update-member.dto';
import { MemberResponse, MemberListResponse, MemberStatsResponse } from './dto/member-response.dto';

@ApiTags('members')
@Controller('members')
export class MembersController {
  constructor(private readonly membersService: MembersService) {}

  @Get()
  @ApiOperation({ summary: '회원 목록 조회', description: '전체 회원 목록을 조회합니다.' })
  @ApiQuery({ name: 'limit', required: false, description: '조회할 회원 수', example: 10 })
  @ApiResponse({ status: 200, description: '회원 목록 조회 성공', type: MemberListResponse })
  async findAll(@Query('limit') limit?: string) {
    const limitNum = limit ? parseInt(limit, 10) : 10;
    return this.membersService.findAll(limitNum);
  }

  @Get('stats/summary')
  @ApiOperation({ summary: '회원 통계 조회', description: '회원 통계 정보를 조회합니다.' })
  @ApiResponse({ status: 200, description: '회원 통계 조회 성공', type: MemberStatsResponse })
  async getStats() {
    return this.membersService.getStats();
  }

  @Get(':id')
  @ApiOperation({ summary: '특정 회원 조회', description: '회원 ID로 특정 회원을 조회합니다.' })
  @ApiParam({ name: 'id', description: '회원 ID', example: 'user001' })
  @ApiResponse({ status: 200, description: '회원 조회 성공', type: MemberResponse })
  @ApiResponse({ status: 404, description: '회원을 찾을 수 없음' })
  async findOne(@Param('id') id: string) {
    return this.membersService.findOne(id);
  }

  @Post()
  @ApiOperation({ summary: '회원 생성', description: '새로운 회원을 생성합니다.' })
  @ApiResponse({ status: 201, description: '회원 생성 성공', type: MemberResponse })
  @ApiResponse({ status: 400, description: '잘못된 요청 데이터' })
  async create(@Body() createMemberDto: CreateMemberDto) {
    return this.membersService.create(createMemberDto);
  }

  @Put(':id')
  @ApiOperation({ summary: '회원 정보 수정', description: '회원 정보를 수정합니다.' })
  @ApiParam({ name: 'id', description: '회원 ID', example: 'user001' })
  @ApiResponse({ status: 200, description: '회원 수정 성공', type: MemberResponse })
  @ApiResponse({ status: 404, description: '회원을 찾을 수 없음' })
  async update(@Param('id') id: string, @Body() updateMemberDto: UpdateMemberDto) {
    return this.membersService.update(id, updateMemberDto);
  }

  @Delete(':id')
  @ApiOperation({ summary: '회원 삭제', description: '회원을 삭제합니다.' })
  @ApiParam({ name: 'id', description: '회원 ID', example: 'user001' })
  @ApiResponse({ status: 200, description: '회원 삭제 성공' })
  @ApiResponse({ status: 404, description: '회원을 찾을 수 없음' })
  async remove(@Param('id') id: string) {
    return this.membersService.remove(id);
  }
}
