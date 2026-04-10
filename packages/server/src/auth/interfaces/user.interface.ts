export interface User {
  id: string;
  username: string;
  email?: string;
  firstName?: string;
  lastName?: string;
  displayName?: string;
  roles?: string[];
  permissions?: string[];
  metadata?: Record<string, any>;
  createdAt?: Date;
  updatedAt?: Date;
  lastLoginAt?: Date;
  isActive?: boolean;
  isEmailVerified?: boolean;
  provider?: string;
  providerId?: string;
}

export interface UserContext extends User {
  accessToken?: string;
  refreshToken?: string;
  expiresAt?: Date;
}

export interface AuthenticatedUser {
  userId: string;
  username: string;
  email?: string;
  roles: string[];
  permissions?: string[];
  customAttributes?: Record<string, any>;
  sessionId?: string;
  provider: string;
  accessToken?: string;
  refreshToken?: string;
}

export interface UserClaims {
  sub: string;
  preferred_username?: string;
  email?: string;
  email_verified?: boolean;
  name?: string;
  given_name?: string;
  family_name?: string;
  roles?: string[];
  groups?: string[];
  permissions?: string[];
  [key: string]: any;
}
