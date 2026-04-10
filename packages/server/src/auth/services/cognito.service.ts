import * as crypto from 'crypto';
import {
  BadRequestException,
  Inject,
  Injectable,
  Optional,
  UnauthorizedException,
} from '@nestjs/common';
import {
  AdminCreateUserCommand,
  ChangePasswordCommand,
  CognitoIdentityProviderClient,
  ConfirmForgotPasswordCommand,
  ForgotPasswordCommand,
  GetUserCommand,
  GlobalSignOutCommand,
  InitiateAuthCommand,
  RespondToAuthChallengeCommand,
} from '@aws-sdk/client-cognito-identity-provider';

import { AUTH_MODULE_OPTIONS } from '../constants';
import { AuthModuleOptions } from '../interfaces/auth.interface';
import { User } from '../interfaces/user.interface';

@Injectable()
export class CognitoService {
  private readonly cognitoClient?: CognitoIdentityProviderClient;

  constructor(
    @Optional() @Inject(AUTH_MODULE_OPTIONS) private readonly options?: AuthModuleOptions,
  ) {
    if (options?.cognito) {
      this.cognitoClient = new CognitoIdentityProviderClient({
        region: options.cognito.region,
      });
    }
  }

  /**
   * 로그인
   */
  async login(username: string, password: string, clientId?: string): Promise<any> {
    if (!this.options?.cognito || !this.cognitoClient) {
      throw new Error('Cognito configuration is required');
    }

    const actualClientId = clientId || this.options.cognito.clientId;

    try {
      const secretHash = this.generateSecretHash(username, actualClientId);

      const command = new InitiateAuthCommand({
        AuthFlow: 'USER_PASSWORD_AUTH',
        ClientId: actualClientId,
        AuthParameters: {
          USERNAME: username,
          PASSWORD: password,
          ...(secretHash && { SECRET_HASH: secretHash }),
        },
      });

      const response = await this.cognitoClient.send(command);

      if (response.ChallengeName) {
        throw new BadRequestException({
          message: 'Authentication challenge required',
          challengeName: response.ChallengeName,
          session: response.Session,
          challengeParameters: response.ChallengeParameters,
        });
      }

      return {
        accessToken: response.AuthenticationResult?.AccessToken,
        refreshToken: response.AuthenticationResult?.RefreshToken,
        idToken: response.AuthenticationResult?.IdToken,
        tokenType: 'Bearer',
        expiresIn: response.AuthenticationResult?.ExpiresIn || 3600,
      };
    } catch (error: any) {
      if (error instanceof BadRequestException) {
        throw error;
      }
      throw new UnauthorizedException(error.message || 'Authentication failed');
    }
  }

  /**
   * 사용자 인증
   */
  async authenticate(username: string, password: string): Promise<any> {
    if (!this.options?.cognito || !this.cognitoClient) {
      throw new Error('Cognito configuration is required');
    }

    try {
      const secretHash = this.generateSecretHash(username);

      const command = new InitiateAuthCommand({
        AuthFlow: 'USER_PASSWORD_AUTH',
        ClientId: this.options.cognito.clientId,
        AuthParameters: {
          USERNAME: username,
          PASSWORD: password,
          ...(secretHash && { SECRET_HASH: secretHash }),
        },
      });

      const response = await this.cognitoClient.send(command);

      if (response.ChallengeName) {
        return {
          challengeName: response.ChallengeName,
          session: response.Session,
          challengeParameters: response.ChallengeParameters,
        };
      }

      return {
        accessToken: response.AuthenticationResult?.AccessToken,
        idToken: response.AuthenticationResult?.IdToken,
        refreshToken: response.AuthenticationResult?.RefreshToken,
        expiresIn: response.AuthenticationResult?.ExpiresIn,
      };
    } catch (error: any) {
      throw new UnauthorizedException(error.message || 'Authentication failed');
    }
  }

  /**
   * 인증 챌린지 응답
   */
  async respondToAuthChallenge(
    challengeName: string,
    session: string,
    challengeResponses: Record<string, string>,
  ): Promise<any> {
    if (!this.options?.cognito || !this.cognitoClient) {
      throw new Error('Cognito configuration is required');
    }

    try {
      const command = new RespondToAuthChallengeCommand({
        ChallengeName: challengeName as any,
        ClientId: this.options.cognito.clientId,
        Session: session,
        ChallengeResponses: {
          ...challengeResponses,
          ...(this.options.cognito.clientSecret && {
            SECRET_HASH: this.generateSecretHash(challengeResponses.USERNAME),
          }),
        },
      });

      const response = await this.cognitoClient.send(command);

      if (response.ChallengeName) {
        return {
          challengeName: response.ChallengeName,
          session: response.Session,
          challengeParameters: response.ChallengeParameters,
        };
      }

      return {
        accessToken: response.AuthenticationResult?.AccessToken,
        idToken: response.AuthenticationResult?.IdToken,
        refreshToken: response.AuthenticationResult?.RefreshToken,
        expiresIn: response.AuthenticationResult?.ExpiresIn,
      };
    } catch (error: any) {
      throw new UnauthorizedException(error.message || 'Challenge response failed');
    }
  }

  /**
   * 리프레시 토큰으로 새 토큰 획득
   */
  async refreshToken(refreshToken: string, username?: string): Promise<any> {
    if (!this.options?.cognito || !this.cognitoClient) {
      throw new Error('Cognito configuration is required');
    }

    try {
      const secretHash = username ? this.generateSecretHash(username) : undefined;

      const command = new InitiateAuthCommand({
        AuthFlow: 'REFRESH_TOKEN_AUTH',
        ClientId: this.options.cognito.clientId,
        AuthParameters: {
          REFRESH_TOKEN: refreshToken,
          ...(secretHash && { SECRET_HASH: secretHash }),
        },
      });

      const response = await this.cognitoClient.send(command);

      return {
        accessToken: response.AuthenticationResult?.AccessToken,
        idToken: response.AuthenticationResult?.IdToken,
        expiresIn: response.AuthenticationResult?.ExpiresIn,
      };
    } catch {
      throw new UnauthorizedException('Invalid refresh token');
    }
  }

  /**
   * 로그아웃
   */
  async logout(accessToken: string): Promise<void> {
    if (!this.cognitoClient) {
      throw new Error('Cognito configuration is required');
    }

    try {
      const command = new GlobalSignOutCommand({
        AccessToken: accessToken,
      });

      await this.cognitoClient.send(command);
    } catch {
      // 로그아웃 실패는 무시
    }
  }

  /**
   * 사용자 정보 조회
   */
  async getUserInfo(accessToken: string): Promise<User> {
    if (!this.cognitoClient) {
      throw new Error('Cognito configuration is required');
    }

    try {
      const command = new GetUserCommand({
        AccessToken: accessToken,
      });

      const response = await this.cognitoClient.send(command);

      const attributes = this.parseAttributes(response.UserAttributes || []);

      return {
        id: attributes.sub,
        username: response.Username || attributes.email,
        email: attributes.email,
        firstName: attributes.given_name,
        lastName: attributes.family_name,
        displayName: attributes.name,
        roles: this.extractRoles(attributes),
        isEmailVerified: attributes.email_verified === 'true',
        provider: 'cognito',
        providerId: attributes.sub,
        metadata: attributes,
      };
    } catch {
      throw new UnauthorizedException('Failed to get user info');
    }
  }

  /**
   * 비밀번호 재설정 요청
   */
  async forgotPassword(username: string): Promise<void> {
    if (!this.options?.cognito || !this.cognitoClient) {
      throw new Error('Cognito configuration is required');
    }

    try {
      const secretHash = this.generateSecretHash(username);

      const command = new ForgotPasswordCommand({
        ClientId: this.options.cognito.clientId,
        Username: username,
        ...(secretHash && { SecretHash: secretHash }),
      });

      await this.cognitoClient.send(command);
    } catch (error: any) {
      throw new BadRequestException(error.message || 'Failed to initiate password reset');
    }
  }

  /**
   * 비밀번호 재설정 확인
   */
  async confirmForgotPassword(
    username: string,
    confirmationCode: string,
    newPassword: string,
  ): Promise<void> {
    if (!this.options?.cognito || !this.cognitoClient) {
      throw new Error('Cognito configuration is required');
    }

    try {
      const secretHash = this.generateSecretHash(username);

      const command = new ConfirmForgotPasswordCommand({
        ClientId: this.options.cognito.clientId,
        Username: username,
        ConfirmationCode: confirmationCode,
        Password: newPassword,
        ...(secretHash && { SecretHash: secretHash }),
      });

      await this.cognitoClient.send(command);
    } catch (error: any) {
      throw new BadRequestException(error.message || 'Failed to reset password');
    }
  }

  /**
   * 비밀번호 변경
   */
  async changePassword(
    accessToken: string,
    previousPassword: string,
    proposedPassword: string,
  ): Promise<void> {
    if (!this.cognitoClient) {
      throw new Error('Cognito configuration is required');
    }

    try {
      const command = new ChangePasswordCommand({
        AccessToken: accessToken,
        PreviousPassword: previousPassword,
        ProposedPassword: proposedPassword,
      });

      await this.cognitoClient.send(command);
    } catch (error: any) {
      throw new BadRequestException(error.message || 'Failed to change password');
    }
  }

  /**
   * 관리자: 사용자 생성
   */
  async adminCreateUser(
    username: string,
    email: string,
    temporaryPassword?: string,
    attributes?: Record<string, string>,
  ): Promise<any> {
    if (!this.options?.cognito || !this.cognitoClient) {
      throw new Error('Cognito configuration is required');
    }

    try {
      const userAttributes = [
        { Name: 'email', Value: email },
        { Name: 'email_verified', Value: 'true' },
      ];

      if (attributes) {
        Object.entries(attributes).forEach(([key, value]) => {
          userAttributes.push({ Name: key, Value: value });
        });
      }

      const command = new AdminCreateUserCommand({
        UserPoolId: this.options.cognito.userPoolId,
        Username: username,
        UserAttributes: userAttributes,
        TemporaryPassword: temporaryPassword,
        MessageAction: temporaryPassword ? 'SUPPRESS' : 'RESEND',
      });

      const response = await this.cognitoClient.send(command);
      return response.User;
    } catch (error: any) {
      throw new BadRequestException(error.message || 'Failed to create user');
    }
  }

  /**
   * Secret Hash 생성 (Client Secret이 있는 경우)
   */
  private generateSecretHash(username: string, clientId?: string): string | undefined {
    if (!this.options?.cognito?.clientSecret) {
      return undefined;
    }

    const actualClientId = clientId || this.options.cognito.clientId;
    const message = username + actualClientId;
    const hmac = crypto.createHmac('sha256', this.options.cognito.clientSecret);
    hmac.update(message);
    return hmac.digest('base64');
  }

  /**
   * 속성 파싱
   */
  private parseAttributes(
    attributes: Array<{ Name?: string; Value?: string }>,
  ): Record<string, any> {
    const result: Record<string, any> = {};

    attributes.forEach((attr) => {
      if (attr.Name && attr.Value !== undefined) {
        result[attr.Name] = attr.Value;
      }
    });

    return result;
  }

  /**
   * 역할 추출
   */
  private extractRoles(attributes: Record<string, any>): string[] {
    const roles: string[] = [];

    // Cognito 그룹
    if (attributes['cognito:groups']) {
      const groups = attributes['cognito:groups'].split(',');
      roles.push(...groups);
    }

    // 커스텀 역할
    if (attributes['custom:roles']) {
      const customRoles = attributes['custom:roles'].split(',');
      roles.push(...customRoles);
    }

    return [...new Set(roles)];
  }
}
