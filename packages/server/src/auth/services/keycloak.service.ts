import {
  Inject,
  Injectable,
  InternalServerErrorException,
  Optional,
  UnauthorizedException,
  NotFoundException,
} from '@nestjs/common';
import axios, { AxiosInstance } from 'axios';

import { AUTH_MODULE_OPTIONS } from '../constants';
import { AuthModuleOptions } from '../interfaces/auth.interface';
import { User } from '../interfaces/user.interface';

@Injectable()
export class KeycloakService {
  private readonly axiosInstance?: AxiosInstance;
  private accessToken?: string;
  private tokenExpiry?: Date;

  constructor(
    @Optional() @Inject(AUTH_MODULE_OPTIONS) private readonly options?: AuthModuleOptions,
  ) {
    if (options?.keycloak) {
      this.axiosInstance = axios.create({
        baseURL: `${options.keycloak.serverUrl}/realms/${options.keycloak.realm}`,
        timeout: 10000,
      });
    }
  }

  /**
   * 로그인
   */
  async login(username: string, password: string, clientId?: string, realm?: string): Promise<any> {
    if (!this.options?.keycloak) {
      throw new Error('Keycloak configuration is required');
    }

    const actualClientId = clientId || this.options.keycloak.clientId!;
    const actualRealm = realm || this.options.keycloak.realm!;

    try {
      const response = await axios.post(
        `${this.options.keycloak.serverUrl}/realms/${actualRealm}/protocol/openid-connect/token`,
        new URLSearchParams({
          grant_type: 'password',
          client_id: actualClientId,
          client_secret: this.options.keycloak.clientSecret || '',
          username,
          password,
        }),
        {
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
          },
        },
      );

      return {
        accessToken: response.data.access_token,
        refreshToken: response.data.refresh_token,
        idToken: response.data.id_token,
        tokenType: response.data.token_type || 'Bearer',
        expiresIn: response.data.expires_in,
      };
    } catch {
      throw new UnauthorizedException('Invalid credentials');
    }
  }

  /**
   * 사용자 인증
   */
  async authenticate(username: string, password: string): Promise<any> {
    if (!this.options?.keycloak || !this.axiosInstance) {
      throw new Error('Keycloak configuration is required');
    }

    try {
      const response = await this.axiosInstance.post(
        '/protocol/openid-connect/token',
        new URLSearchParams({
          grant_type: 'password',
          client_id: this.options.keycloak.clientId!,
          client_secret: this.options.keycloak.clientSecret || '',
          username,
          password,
        }),
        {
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
          },
        },
      );

      return response.data;
    } catch {
      throw new UnauthorizedException('Invalid credentials');
    }
  }

  /**
   * 리프레시 토큰으로 새 토큰 획득
   */
  async refreshToken(refreshToken: string): Promise<any> {
    if (!this.options?.keycloak || !this.axiosInstance) {
      throw new Error('Keycloak configuration is required');
    }

    try {
      const response = await this.axiosInstance.post(
        '/protocol/openid-connect/token',
        new URLSearchParams({
          grant_type: 'refresh_token',
          client_id: this.options.keycloak.clientId!,
          client_secret: this.options.keycloak.clientSecret || '',
          refresh_token: refreshToken,
        }),
        {
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
          },
        },
      );

      return response.data;
    } catch {
      throw new UnauthorizedException('Invalid refresh token');
    }
  }

  /**
   * 로그아웃
   */
  async logout(refreshToken: string): Promise<void> {
    if (!this.options?.keycloak || !this.axiosInstance) {
      throw new Error('Keycloak configuration is required');
    }

    try {
      await this.axiosInstance.post(
        '/protocol/openid-connect/logout',
        new URLSearchParams({
          client_id: this.options.keycloak.clientId!,
          client_secret: this.options.keycloak.clientSecret || '',
          refresh_token: refreshToken,
        }),
        {
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
          },
        },
      );
    } catch {
      // 로그아웃 실패는 무시
    }
  }

  /**
   * 토큰 정보 조회
   */
  async introspectToken(token: string): Promise<any> {
    if (!this.options?.keycloak || !this.axiosInstance) {
      throw new Error('Keycloak configuration is required');
    }

    try {
      const response = await this.axiosInstance.post(
        '/protocol/openid-connect/token/introspect',
        new URLSearchParams({
          client_id: this.options.keycloak.clientId!,
          client_secret: this.options.keycloak.clientSecret || '',
          token,
        }),
        {
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
          },
        },
      );

      return response.data;
    } catch {
      throw new UnauthorizedException('Failed to introspect token');
    }
  }

  /**
   * 사용자 정보 조회
   */
  async getUserInfo(accessToken: string): Promise<User> {
    if (!this.options?.keycloak || !this.axiosInstance) {
      throw new Error('Keycloak configuration is required');
    }

    try {
      const response = await this.axiosInstance.get('/protocol/openid-connect/userinfo', {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });

      const userInfo = response.data;

      return {
        id: userInfo.sub,
        username: userInfo.preferred_username || userInfo.email,
        email: userInfo.email,
        firstName: userInfo.given_name,
        lastName: userInfo.family_name,
        displayName: userInfo.name,
        roles: this.extractRoles(userInfo),
        isEmailVerified: userInfo.email_verified,
        provider: 'keycloak',
        providerId: userInfo.sub,
        metadata: userInfo,
      };
    } catch {
      throw new UnauthorizedException('Failed to get user info');
    }
  }

  /**
   * PKCE Authorization Code 교환
   */
  async exchangeAuthorizationCode(
    code: string,
    codeVerifier: string,
    redirectUri: string,
  ): Promise<any> {
    if (!this.options?.keycloak || !this.axiosInstance) {
      throw new Error('Keycloak configuration is required');
    }

    const params = new URLSearchParams({
      grant_type: 'authorization_code',
      client_id: this.options.keycloak.clientId!,
      code,
      code_verifier: codeVerifier,
      redirect_uri: redirectUri,
    });

    // clientSecret이 있을 때만 추가 (Public/Confidential 모두 지원)
    if (this.options.keycloak.clientSecret) {
      params.append('client_secret', this.options.keycloak.clientSecret);
    }

    try {
      const response = await this.axiosInstance.post('/protocol/openid-connect/token', params, {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      });

      return {
        accessToken: response.data.access_token,
        refreshToken: response.data.refresh_token,
        idToken: response.data.id_token,
        tokenType: response.data.token_type || 'Bearer',
        expiresIn: response.data.expires_in,
      };
    } catch {
      throw new UnauthorizedException('Authorization code exchange failed');
    }
  }

  /**
   * 서비스 계정 토큰 획득
   */
  async getServiceAccountToken(): Promise<string> {
    if (!this.options?.keycloak || !this.axiosInstance) {
      throw new Error('Keycloak configuration is required');
    }

    // 캐시된 토큰이 유효한 경우 반환
    if (this.accessToken && this.tokenExpiry && new Date() < this.tokenExpiry) {
      return this.accessToken;
    }

    try {
      const response = await this.axiosInstance.post(
        '/protocol/openid-connect/token',
        new URLSearchParams({
          grant_type: 'client_credentials',
          client_id: this.options.keycloak.clientId!,
          client_secret: this.options.keycloak.clientSecret || '',
        }),
        {
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
          },
        },
      );

      this.accessToken = response.data.access_token;
      this.tokenExpiry = new Date(Date.now() + (response.data.expires_in - 60) * 1000);

      return this.accessToken || '';
    } catch (error: any) {
      throw new Error(`Failed to get service account token: ${error.message}`);
    }
  }

  /**
   * 역할 추출
   */
  private extractRoles(userInfo: any): string[] {
    const roles: string[] = [];

    // realm_access 역할
    if (userInfo.realm_access?.roles) {
      roles.push(...userInfo.realm_access.roles);
    }

    // resource_access 역할
    if (this.options?.keycloak?.clientId && userInfo.resource_access) {
      const clientRoles = userInfo.resource_access[this.options.keycloak.clientId];
      if (clientRoles?.roles) {
        roles.push(...clientRoles.roles);
      }
    }

    // groups를 역할로 매핑
    if (userInfo.groups) {
      roles.push(...userInfo.groups);
    }

    return [...new Set(roles)];
  }

  /**
   * 토큰 교환 (Token Exchange)
   */
  async exchangeToken(subjectToken: string, audience?: string): Promise<any> {
    if (!this.options?.keycloak || !this.axiosInstance) {
      throw new Error('Keycloak configuration is required');
    }

    try {
      const response = await this.axiosInstance.post(
        '/protocol/openid-connect/token',
        new URLSearchParams({
          grant_type: 'urn:ietf:params:oauth:grant-type:token-exchange',
          client_id: this.options.keycloak.clientId!,
          client_secret: this.options.keycloak.clientSecret || '',
          subject_token: subjectToken,
          requested_token_type: 'urn:ietf:params:oauth:token-type:access_token',
          audience: audience || this.options.keycloak.clientId!,
        }),
        {
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
          },
        },
      );

      return response.data;
    } catch {
      throw new UnauthorizedException('Token exchange failed');
    }
  }

  /**
   * Keycloak 사용자 정보 업데이트 (Admin API)
   */
  async updateUser(
    userId: string,
    userData: {
      firstName?: string;
      lastName?: string;
    },
  ): Promise<void> {
    if (!this.options?.keycloak) {
      throw new Error('Keycloak configuration is required');
    }

    try {
      const adminToken = await this.getServiceAccountToken();

      const response = await axios.put(
        `${this.options.keycloak.serverUrl}/admin/realms/${this.options.keycloak.realm}/users/${userId}`,
        userData,
        {
          headers: {
            Authorization: `Bearer ${adminToken}`,
            'Content-Type': 'application/json',
          },
        },
      );

      if (response.status !== 204) {
        throw new Error(`Failed to update user: ${response.status}`);
      }
    } catch (error: any) {
      if (axios.isAxiosError(error) && error.response) {
        throw new InternalServerErrorException(
          `Failed to update Keycloak user: ${error.response.status} ${error.response.statusText}`,
          { cause: error.response.data },
        );
      }
      throw new InternalServerErrorException(`Failed to update Keycloak user: ${error.message}`);
    }
  }

  /**
   * Keycloak Admin API 호출 헬퍼 메소드
   */
  private async callKeycloakAdminApi(method: 'get' | 'put', path: string, data?: any) {
    if (!this.options?.keycloak) {
      throw new InternalServerErrorException('Keycloak configuration is required');
    }

    const token = await this.getServiceAccountToken();
    const url = `${this.options.keycloak.serverUrl}/admin/realms/${this.options.keycloak.realm}${path}`;

    try {
      const response = await axios({
        method,
        url,
        data,
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });
      return response.data;
    } catch (error: any) {
      if (axios.isAxiosError(error) && error.response?.status === 404) {
        throw new NotFoundException(`Resource at ${path} not found`);
      }

      throw new InternalServerErrorException(`Keycloak Admin API request failed: ${error.message}`);
    }
  }

  /**
   * 사용자 attributes 조회
   */
  async getUserAttributes(userId: string): Promise<Record<string, string[]>> {
    const userData = await this.callKeycloakAdminApi('get', `/users/${userId}`);
    return userData?.attributes || {};
  }

  /**
   * 사용자 attributes 추가 (기존 attributes 유지)
   */
  async upsertUserAttributes(userId: string, attributes: Record<string, string[]>): Promise<void> {
    const existingAttributes = await this.getUserAttributes(userId);

    const updatedAttributes = {
      ...existingAttributes,
      ...attributes,
    };

    await this.callKeycloakAdminApi('put', `/users/${userId}`, { attributes: updatedAttributes });
  }

  /**
   * 특정 attribute 값 수정
   */
  async updateAttribute(
    userId: string,
    attributeName: string,
    attributeValue: string[],
  ): Promise<void> {
    const existingAttributes = await this.getUserAttributes(userId);

    // attribute 존재 여부 확인
    if (!existingAttributes.hasOwnProperty(attributeName)) {
      throw new NotFoundException(`Attribute '${attributeName}' does not exist for user ${userId}`);
    }

    const updatedAttributes = {
      ...existingAttributes,
      [attributeName]: attributeValue,
    };

    await this.callKeycloakAdminApi('put', `/users/${userId}`, { attributes: updatedAttributes });
  }
}
