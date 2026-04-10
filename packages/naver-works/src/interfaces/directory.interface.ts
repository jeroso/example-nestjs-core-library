/**
 * NAVER WORKS Directory API 인터페이스
 * 문서: https://developers.worksmobile.com/kr/docs/user-list
 */

/**
 * 구성원 목록 조회 Query Parameters
 */
export interface GetUsersQueryParams {
  /**
   * 도메인 ID (필수)
   */
  domainId: number;

  /**
   * 조회 개수 (default: 100, min: 1, max: 100)
   */
  count?: number;

  /**
   * 커서값 (페이지네이션)
   */
  cursor?: string;

  /**
   * 검색 필터링 타입
   * VIP: 즐겨찾는 연락처로 지정한 구성원
   */
  searchFilterType?: 'VIP';

  /**
   * 정렬 대상 (default: CREATED_TIME)
   */
  orderBy?: 'NAME' | 'CREATED_TIME';

  /**
   * 정렬 순서 (default: ASCENDING)
   */
  sortOrder?: 'ASCENDING' | 'DESCENDING';
}

/**
 * 휴직 정보
 */
export interface LeaveOfAbsence {
  /**
   * 시작 시간 (ISO-8601)
   */
  startTime?: string | null;

  /**
   * 종료 시간 (ISO-8601)
   */
  endTime?: string | null;

  /**
   * 현재 휴직 상태 여부
   * true: 현재 휴직 중
   * false: 휴직이 아니거나 휴직이 예약된 경우
   */
  isLeaveOfAbsence: boolean;
}

/**
 * 이름 정보
 */
export interface UserName {
  /**
   * 성 (maxLength: 80)
   */
  lastName?: string | null;

  /**
   * 이름 (maxLength: 80)
   */
  firstName?: string | null;

  /**
   * 후리가나 성 (가타가나만, maxLength: 100)
   */
  phoneticLastName?: string | null;

  /**
   * 후리가나 이름 (가타가나만, maxLength: 100)
   */
  phoneticFirstName?: string | null;
}

/**
 * 다국어 이름
 */
export interface UserI18nName {
  /**
   * 다국어 언어 코드
   */
  language: 'ko_KR' | 'ja_JP' | 'zh_CN' | 'zh_TW' | 'en_US';

  /**
   * 다국어 이름 (조직도에서 뒤쪽에 노출, maxLength: 100)
   */
  firstName?: string | null;

  /**
   * 다국어 성 (조직도에서 앞쪽에 노출, maxLength: 100)
   */
  lastName?: string | null;
}

/**
 * 조직 단위 (orgUnit)
 */
export interface OrgUnit {
  /**
   * 조직 ID
   */
  orgUnitId: string;

  /**
   * 고객사에서 관리하는 조직 외부 키 (maxLength: 100)
   */
  orgUnitExternalKey?: string | null;

  /**
   * 조직 이름
   */
  orgUnitName?: string;

  /**
   * 조직 메일 주소
   */
  orgUnitEmail?: string;

  /**
   * 대표 조직 여부
   */
  primary: boolean;

  /**
   * 직책 ID
   */
  positionId?: string | null;

  /**
   * 고객사에서 관리하는 직책 외부 키 (maxLength: 100)
   */
  positionExternalKey?: string | null;

  /**
   * 직책 이름
   */
  positionName?: string | null;

  /**
   * 조직장 여부 (default: false)
   */
  isManager?: boolean;

  /**
   * 구성원 공개 여부 (default: true)
   */
  visible?: boolean;

  /**
   * 조직 기능 사용 여부 (default: true)
   */
  useTeamFeature?: boolean;
}

/**
 * 사용자 조직 정보
 */
export interface UserOrganization {
  /**
   * 도메인 ID
   */
  domainId: number;

  /**
   * 대표 도메인 여부
   */
  primary: boolean;

  /**
   * 고객사에서 관리하는 구성원 외부 키 (maxLength: 100)
   */
  userExternalKey?: string | null;

  /**
   * 메일 주소 (maxLength: 90)
   */
  email?: string;

  /**
   * 직급 ID
   */
  levelId?: string | null;

  /**
   * 고객사에서 관리하는 직급 외부 키 (maxLength: 100)
   */
  levelExternalKey?: string | null;

  /**
   * 직급 이름
   */
  levelName?: string | null;

  /**
   * 임원 여부
   */
  executive?: boolean;

  /**
   * 회사 이름
   */
  organizationName?: string;

  /**
   * 조직 목록 (max 30개)
   */
  orgUnits?: OrgUnit[];
}

/**
 * 메신저 정보
 */
export interface Messenger {
  /**
   * 메신저 프로토콜
   */
  protocol: 'LINE' | 'FACEBOOK' | 'TWITTER' | 'CUSTOM';

  /**
   * 프로토콜이 CUSTOM일 때 사용자 지정값 (maxLength: 100)
   */
  customProtocol?: string;

  /**
   * 메신저 ID (1~100자)
   */
  messengerId: string;
}

/**
 * 사용자 지정 필드 (deprecated)
 */
export interface UserCustomField {
  /**
   * 사용자 지정 필드 식별값
   */
  customFieldId: string;

  /**
   * 사용자 지정 필드 외부키 (maxLength: 100)
   */
  customFieldExternalKey?: string | null;

  /**
   * 노출 텍스트 (maxLength: 100)
   */
  value?: string | null;

  /**
   * URL (maxLength: 300)
   */
  link?: string | null;
}

/**
 * 커스텀 속성 링크
 */
export interface CustomPropertyLink {
  /**
   * 텍스트 (maxLength: 100)
   */
  text?: string | null;

  /**
   * URL (maxLength: 300)
   */
  link: string;
}

/**
 * 커스텀 속성
 * propertyType에 따라 값의 타입이 달라짐
 */
export type CustomProperties = Record<
  string,
  string | string[] | number | number[] | CustomPropertyLink | CustomPropertyLink[]
>;

/**
 * 연결된 연락처
 */
export interface UserRelation {
  /**
   * 연결된 연락처 구성원 ID
   */
  relationUserId: string;

  /**
   * 관계명 (maxLength: 50)
   */
  relationName: string;

  /**
   * 외부 키 (maxLength: 100)
   */
  externalKey?: string | null;
}

/**
 * 구성원 정보 (UserResponse)
 */
export interface UserResponse {
  /**
   * 도메인 ID
   */
  domainId: number;

  /**
   * 구성원 ID
   */
  userId?: string;

  /**
   * 고객사에서 관리하는 구성원 외부 키 (%, \, #, /, ? 포함 불가, maxLength: 100)
   */
  userExternalKey?: string | null;

  /**
   * 도메인 관리자 여부
   */
  isAdministrator?: boolean;

  /**
   * 대기 중 여부
   */
  isPending?: boolean;

  /**
   * 일시 정지 여부
   */
  isSuspended?: boolean;

  /**
   * 삭제 여부
   */
  isDeleted?: boolean;

  /**
   * 활성화 여부
   */
  isAwaiting?: boolean;

  /**
   * 휴직 정보
   */
  leaveOfAbsence?: LeaveOfAbsence;

  /**
   * 일시 정지 사유
   * MASTER: 관리자에 의한 일시 정지
   * LOGIN_FAIL: 로그인 실패
   */
  suspendedReason?: 'MASTER' | 'LOGIN_FAIL' | null;

  /**
   * 계정 메일 주소 (localpart@domain 형식, maxLength: 90)
   */
  email: string;

  /**
   * 이름 정보
   */
  userName: UserName;

  /**
   * 다국어 이름 목록
   */
  i18nNames?: UserI18nName[];

  /**
   * 닉네임 (maxLength: 100)
   */
  nickName?: string | null;

  /**
   * 개인 메일 주소 (maxLength: 256)
   */
  privateEmail?: string | null;

  /**
   * 보조 메일 주소 목록 (max 10개)
   */
  aliasEmails?: string[];

  /**
   * 고용 형태 ID
   */
  employmentTypeId?: string | null;

  /**
   * 고용 형태 외부 키 (maxLength: 100)
   */
  employmentTypeExternalKey?: string | null;

  /**
   * 고용 형태 이름
   */
  employmentTypeName?: string | null;

  /**
   * 사용자 유형 ID
   */
  userTypeId?: string | null;

  /**
   * 사용자 유형 외부 키 (maxLength: 100)
   */
  userTypeExternalKey?: string | null;

  /**
   * 사용자 유형 이름
   */
  userTypeName?: string | null;

  /**
   * 사용자 유형 코드 (maxLength: 50)
   */
  userTypeCode?: string | null;

  /**
   * 구성원 자동 완성 및 검색 가능 여부 (default: true)
   */
  searchable?: boolean;

  /**
   * 구성원이 소속된 도메인(회사) 목록 (원직+겸직)
   */
  organizations?: UserOrganization[];

  /**
   * 전화번호 (maxLength: 100)
   */
  telephone?: string | null;

  /**
   * 휴대폰 번호 (maxLength: 100)
   */
  cellPhone?: string | null;

  /**
   * 근무처 (maxLength: 100)
   */
  location?: string | null;

  /**
   * 업무 (maxLength: 100)
   */
  task?: string | null;

  /**
   * 메신저 정보
   */
  messenger?: Messenger | null;

  /**
   * 생일 양력/음력 구분
   * SOLAR: 양력
   * LUNAR: 음력
   */
  birthdayCalendarType?: 'SOLAR' | 'LUNAR' | null;

  /**
   * 생일 (YYYY-MM-DD)
   */
  birthday?: string | null;

  /**
   * 언어 코드
   */
  locale?: 'ko_KR' | 'ja_JP' | 'en_US' | 'zh_CN' | 'zh_TW';

  /**
   * 입사일 (YYYY-MM-DD)
   */
  hiredDate?: string | null;

  /**
   * 타임존 (예: Europe/Berlin, Asia/Seoul)
   */
  timeZone?: string;

  /**
   * 사용자 지정 필드 (deprecated, max 50개)
   */
  customFields?: UserCustomField[];

  /**
   * 구성원 커스텀 속성
   */
  customProperties?: CustomProperties;

  /**
   * 연결된 연락처 목록 (max 10개)
   */
  relations?: UserRelation[];

  /**
   * 계정 활성화 일자 (ISO-8601, 미래 날짜만 가능)
   */
  activationDate?: string | null;

  /**
   * 사원 번호 (1~20자)
   */
  employeeNumber?: string | null;
}

/**
 * 응답 메타데이터
 */
export interface ResponseMetaData {
  /**
   * 다음 목록 조회 시 사용하는 커서값
   */
  nextCursor?: string;
}

/**
 * 구성원 목록 응답
 */
export interface GetUsersResponse {
  /**
   * 구성원 정보 배열
   */
  users: UserResponse[];

  /**
   * 응답 메타데이터
   */
  responseMetaData?: ResponseMetaData;
}

// ==================== 조직 관련 인터페이스 ====================

/**
 * 조직 정보
 */
export interface Organization {
  orgUnitId: string;
  orgUnitName: string;
  parentOrgUnitId?: string;
  orgUnitPath?: string;
  level?: number;
  displayOrder?: number;
  memberCount?: number;
  type?: string;
  useYn?: boolean;
  createdTime?: string;
  updatedTime?: string;
}

/**
 * 조직 목록 조회 옵션
 */
export interface OrganizationListOptions {
  parentOrgUnitId?: string;
  limit?: number;
  cursor?: string;
}

/**
 * 조직 목록 응답
 */
export interface OrganizationListResponse {
  orgUnits: Organization[];
  nextCursor?: string;
}

// ==================== 그룹 관련 인터페이스 ====================

/**
 * 그룹 정보
 */
export interface Group {
  groupId: string;
  groupName: string;
  description?: string;
  type?: 'organization' | 'private';
  memberCount?: number;
  creatorId?: string;
  createdTime?: string;
  updatedTime?: string;
}

/**
 * 그룹 목록 조회 옵션
 */
export interface GroupListOptions {
  query?: string;
  limit?: number;
  cursor?: string;
}

/**
 * 그룹 목록 응답
 */
export interface GroupListResponse {
  groups: Group[];
  nextCursor?: string;
}

/**
 * 그룹 구성원 응답
 */
export interface GroupMembersResponse {
  members: UserResponse[];
  nextCursor?: string;
}
