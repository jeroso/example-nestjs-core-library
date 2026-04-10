import { Injectable, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';

import { NaverWorksAuthService } from '../auth';
import {
  NaverWorksModuleOptions,
  GetUsersResponse,
  UserResponse,
  Organization,
  OrganizationListOptions,
  OrganizationListResponse,
  Group,
  GroupListOptions,
  GroupListResponse,
  GroupMembersResponse,
} from '../interfaces';

/**
 * 네이버웍스 디렉토리 API 서비스
 */
@Injectable()
export class NaverWorksDirectoryService {
  private readonly logger = new Logger(NaverWorksDirectoryService.name);
  private readonly apiBaseUrl: string;
  private readonly domainId: number;

  constructor(
    private readonly httpService: HttpService,
    private readonly authService: NaverWorksAuthService,
    options: NaverWorksModuleOptions,
  ) {
    this.apiBaseUrl = options.apiBaseUrl || 'https://www.worksapis.com';
    this.domainId = options.domainId;
  }

  /**
   * 구성원 목록 조회 (문서 스펙)
   * @param params 조회 파라미터
   */
  async getUsers(params?: {
    count?: number;
    cursor?: string;
    searchFilterType?: string;
    orderBy?: string;
    sortOrder?: string;
  }): Promise<GetUsersResponse> {
    const accessToken = await this.authService.getAccessToken();

    const queryParams = new URLSearchParams();
    queryParams.append('domainId', this.domainId.toString());

    if (params?.count !== undefined) {
      queryParams.append('count', params.count.toString());
    }
    if (params?.cursor) {
      queryParams.append('cursor', params.cursor);
    }
    if (params?.searchFilterType) {
      queryParams.append('searchFilterType', params.searchFilterType);
    }
    if (params?.orderBy) {
      queryParams.append('orderBy', params.orderBy);
    }
    if (params?.sortOrder) {
      queryParams.append('sortOrder', params.sortOrder);
    }

    const url = `${this.apiBaseUrl}/v1.0/users?${queryParams.toString()}`;

    try {
      const response = await firstValueFrom(
        this.httpService.get<GetUsersResponse>(url, {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        }),
      );

      this.logger.log(
        `Retrieved ${response.data.users?.length || 0} users from domain ${this.domainId}`,
      );
      return response.data;
    } catch (error: any) {
      this.logger.error('Failed to get users', error.response?.data);
      throw new Error(`Failed to get users: ${error.response?.data?.error || error.message}`);
    }
  }

  /**
   * 특정 구성원 정보 조회
   * @param userId 구성원 ID (이메일 또는 사용자 ID)
   */
  async getUser(userId: string): Promise<UserResponse> {
    const accessToken = await this.authService.getAccessToken();

    const url = `${this.apiBaseUrl}/v1.0/users/${userId}?domainId=${this.domainId}`;

    try {
      const response = await firstValueFrom(
        this.httpService.get<UserResponse>(url, {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        }),
      );

      this.logger.log(`Retrieved user: ${userId} from domain ${this.domainId}`);
      return response.data;
    } catch (error: any) {
      this.logger.error(`Failed to get user: ${userId}`, error.response?.data);
      throw new Error(`Failed to get user: ${error.response?.data?.error || error.message}`);
    }
  }

  /**
   * 구성원 상태 목록 조회
   * @param userId 구성원 ID
   */
  async getUserProfileStatuses(userId: string): Promise<any> {
    const accessToken = await this.authService.getAccessToken();

    const url = `${this.apiBaseUrl}/v1.0/users/${userId}/user-profile-statuses`;

    try {
      const response = await firstValueFrom(
        this.httpService.get(url, {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        }),
      );

      this.logger.log(`Retrieved profile statuses for user: ${userId}`);
      return response.data;
    } catch (error: any) {
      this.logger.error(`Failed to get user profile statuses: ${userId}`, error.response?.data);
      throw new Error(
        `Failed to get user profile statuses: ${error.response?.data?.error || error.message}`,
      );
    }
  }

  /**
   * 구성원 상태 조회
   * @param userId 구성원 ID
   * @param userProfileStatusId 상태 ID
   */
  async getUserProfileStatus(userId: string, userProfileStatusId: string): Promise<any> {
    const accessToken = await this.authService.getAccessToken();

    const url = `${this.apiBaseUrl}/v1.0/users/${userId}/user-profile-statuses/${userProfileStatusId}`;

    try {
      const response = await firstValueFrom(
        this.httpService.get(url, {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        }),
      );

      this.logger.log(`Retrieved profile status ${userProfileStatusId} for user: ${userId}`);
      return response.data;
    } catch (error: any) {
      this.logger.error(
        `Failed to get user profile status: ${userId}/${userProfileStatusId}`,
        error.response?.data,
      );
      throw new Error(
        `Failed to get user profile status: ${error.response?.data?.error || error.message}`,
      );
    }
  }

  // ==================== 조직 관련 메서드 ====================

  /**
   * 조직 목록 조회 (v1.0 문서 스펙)
   * @param params 조회 파라미터
   */
  async getOrgunits(params?: { cursor?: string; count?: number }): Promise<any> {
    const accessToken = await this.authService.getAccessToken();

    const queryParams = new URLSearchParams();
    queryParams.append('domainId', this.domainId.toString());
    if (params?.cursor) queryParams.append('cursor', params.cursor);
    if (params?.count) queryParams.append('count', params.count.toString());

    const url = `${this.apiBaseUrl}/v1.0/orgunits?${queryParams.toString()}`;

    try {
      const response = await firstValueFrom(
        this.httpService.get(url, {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        }),
      );

      this.logger.log(`Retrieved ${response.data.orgUnits?.length || 0} orgunits`);
      return response.data;
    } catch (error: any) {
      this.logger.error('Failed to get orgunits', error.response?.data);
      throw new Error(`Failed to get orgunits: ${error.response?.data?.error || error.message}`);
    }
  }

  /**
   * 조직 상세 조회 (v1.0 문서 스펙)
   * @param orgUnitId 조직 ID
   */
  async getOrgunit(orgUnitId: string): Promise<any> {
    const accessToken = await this.authService.getAccessToken();

    const url = `${this.apiBaseUrl}/v1.0/orgunits/${orgUnitId}`;

    try {
      const response = await firstValueFrom(
        this.httpService.get(url, {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        }),
      );

      this.logger.log(`Retrieved orgunit: ${orgUnitId}`);
      return response.data;
    } catch (error: any) {
      this.logger.error(`Failed to get orgunit: ${orgUnitId}`, error.response?.data);
      throw new Error(`Failed to get orgunit: ${error.response?.data?.error || error.message}`);
    }
  }

  /**
   * 조직 구성원 목록 조회 (v1.0 문서 스펙)
   * @param orgUnitId 조직 ID
   * @param params 조회 파라미터
   */
  async getOrgunitMembers(
    orgUnitId: string,
    params?: {
      cursor?: string;
      count?: number;
    },
  ): Promise<any> {
    const accessToken = await this.authService.getAccessToken();

    const queryParams = new URLSearchParams();
    queryParams.append('domainId', this.domainId.toString());
    if (params?.cursor) queryParams.append('cursor', params.cursor);
    if (params?.count) queryParams.append('count', params.count.toString());

    const url = `${this.apiBaseUrl}/v1.0/orgunits/${orgUnitId}/members?${queryParams.toString()}`;

    try {
      const response = await firstValueFrom(
        this.httpService.get(url, {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        }),
      );

      this.logger.log(
        `Retrieved ${response.data.members?.length || 0} members from orgunit: ${orgUnitId}`,
      );
      return response.data;
    } catch (error: any) {
      this.logger.error(`Failed to get orgunit members: ${orgUnitId}`, error.response?.data);
      throw new Error(
        `Failed to get orgunit members: ${error.response?.data?.error || error.message}`,
      );
    }
  }

  /**
   * 조직 목록 조회
   * @param options 조회 옵션
   */
  async getOrganizationList(options?: OrganizationListOptions): Promise<OrganizationListResponse> {
    const accessToken = await this.authService.getAccessToken();

    const params = new URLSearchParams();
    if (options?.parentOrgUnitId) params.append('parentOrgUnitId', options.parentOrgUnitId);
    if (options?.limit) params.append('limit', options.limit.toString());
    if (options?.cursor) params.append('cursor', options.cursor);

    const url = `${this.apiBaseUrl}/directory/v1/orgunits${params.toString() ? `?${params.toString()}` : ''}`;

    try {
      const response = await firstValueFrom(
        this.httpService.get(url, {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        }),
      );

      this.logger.log(`Retrieved ${response.data.orgUnits?.length || 0} organizations`);
      return {
        orgUnits: response.data.orgUnits || [],
        nextCursor: response.data.nextCursor,
      };
    } catch (error: any) {
      this.logger.error('Failed to get organization list', error.response?.data);
      throw new Error(
        `Failed to get organization list: ${error.response?.data?.error || error.message}`,
      );
    }
  }

  /**
   * 특정 조직 정보 조회
   * @param orgUnitId 조직 ID
   */
  async getOrganization(orgUnitId: string): Promise<Organization> {
    const accessToken = await this.authService.getAccessToken();

    try {
      const response = await firstValueFrom(
        this.httpService.get(`${this.apiBaseUrl}/directory/v1/orgunits/${orgUnitId}`, {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        }),
      );

      this.logger.log(`Retrieved organization: ${orgUnitId}`);
      return response.data;
    } catch (error: any) {
      this.logger.error(`Failed to get organization: ${orgUnitId}`, error.response?.data);
      throw new Error(
        `Failed to get organization: ${error.response?.data?.error || error.message}`,
      );
    }
  }

  /**
   * 조직의 하위 조직 목록 조회
   * @param orgUnitId 조직 ID
   */
  async getSubOrganizations(orgUnitId: string): Promise<Organization[]> {
    const response = await this.getOrganizationList({
      parentOrgUnitId: orgUnitId,
    });
    return response.orgUnits;
  }

  // ==================== 그룹 관련 메서드 ====================

  /**
   * 그룹 목록 조회
   * @param options 조회 옵션
   */
  async getGroupList(options?: GroupListOptions): Promise<GroupListResponse> {
    const accessToken = await this.authService.getAccessToken();

    const params = new URLSearchParams();
    if (options?.query) params.append('query', options.query);
    if (options?.limit) params.append('limit', options.limit.toString());
    if (options?.cursor) params.append('cursor', options.cursor);

    const url = `${this.apiBaseUrl}/directory/v1/groups${params.toString() ? `?${params.toString()}` : ''}`;

    try {
      const response = await firstValueFrom(
        this.httpService.get(url, {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        }),
      );

      this.logger.log(`Retrieved ${response.data.groups?.length || 0} groups`);
      return {
        groups: response.data.groups || [],
        nextCursor: response.data.nextCursor,
      };
    } catch (error: any) {
      this.logger.error('Failed to get group list', error.response?.data);
      throw new Error(`Failed to get group list: ${error.response?.data?.error || error.message}`);
    }
  }

  /**
   * 특정 그룹 정보 조회
   * @param groupId 그룹 ID
   */
  async getGroup(groupId: string): Promise<Group> {
    const accessToken = await this.authService.getAccessToken();

    try {
      const response = await firstValueFrom(
        this.httpService.get(`${this.apiBaseUrl}/directory/v1/groups/${groupId}`, {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        }),
      );

      this.logger.log(`Retrieved group: ${groupId}`);
      return response.data;
    } catch (error: any) {
      this.logger.error(`Failed to get group: ${groupId}`, error.response?.data);
      throw new Error(`Failed to get group: ${error.response?.data?.error || error.message}`);
    }
  }

  /**
   * 그룹의 구성원 목록 조회
   * @param groupId 그룹 ID
   * @param options 조회 옵션
   */
  async getGroupMembers(
    groupId: string,
    options?: { limit?: number; cursor?: string },
  ): Promise<GroupMembersResponse> {
    const accessToken = await this.authService.getAccessToken();

    const params = new URLSearchParams();
    if (options?.limit) params.append('limit', options.limit.toString());
    if (options?.cursor) params.append('cursor', options.cursor);

    const url = `${this.apiBaseUrl}/directory/v1/groups/${groupId}/members${params.toString() ? `?${params.toString()}` : ''}`;

    try {
      const response = await firstValueFrom(
        this.httpService.get(url, {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        }),
      );

      this.logger.log(
        `Retrieved ${response.data.members?.length || 0} members from group: ${groupId}`,
      );
      return {
        members: response.data.members || [],
        nextCursor: response.data.nextCursor,
      };
    } catch (error: any) {
      this.logger.error(`Failed to get group members: ${groupId}`, error.response?.data);
      throw new Error(
        `Failed to get group members: ${error.response?.data?.error || error.message}`,
      );
    }
  }
}
