-- Writer 인스턴스 초기화 스크립트
-- UTF-8 설정
SET NAMES utf8mb4;
SET CHARACTER SET utf8mb4;
SET character_set_connection=utf8mb4;

-- Replication 사용자 생성
CREATE USER IF NOT EXISTS 'replicator'@'%' IDENTIFIED WITH mysql_native_password BY 'replicator_password';
GRANT REPLICATION SLAVE ON *.* TO 'replicator'@'%';
FLUSH PRIVILEGES;

-- 데이터베이스 생성 (UTF-8)
CREATE DATABASE IF NOT EXISTS example_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

-- 애플리케이션 사용자 권한 설정
GRANT ALL PRIVILEGES ON example_db.* TO 'example_user'@'%';
FLUSH PRIVILEGES;

-- j2t_member 테이블 생성 (Prisma 스키마와 동일)
USE example_db;

CREATE TABLE IF NOT EXISTS j2t_member (
    idx INT NOT NULL AUTO_INCREMENT,
    mem_id VARCHAR(20) NOT NULL,
    acc_login_id VARCHAR(50) DEFAULT NULL,
    chg_id_yn CHAR(1) DEFAULT 'N',
    mem_name_enc VARCHAR(512) DEFAULT NULL,
    mem_nickname VARCHAR(20) NOT NULL DEFAULT '',
    mem_sms_enc VARCHAR(128) DEFAULT NULL,
    mem_sms1_enc VARCHAR(128) DEFAULT NULL,
    mem_sms2_enc VARCHAR(128) DEFAULT NULL,
    mem_sms3_enc VARCHAR(128) DEFAULT NULL,
    mem_pwd VARCHAR(256) DEFAULT NULL,
    mem_email VARCHAR(256) DEFAULT NULL,
    mem_smsYN CHAR(1) NOT NULL DEFAULT 'Y',
    mem_emailYN CHAR(1) NOT NULL DEFAULT 'N',
    mem_certifyYN CHAR(1) NOT NULL DEFAULT 'N',
    mem_newsYN CHAR(1) NOT NULL DEFAULT 'N',
    mem_newsDate DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    mem_dropYN CHAR(1) NOT NULL DEFAULT 'N',
    mem_dropDate DATETIME DEFAULT NULL,
    mem_grade CHAR(1) NOT NULL DEFAULT 'J',
    mem_staffYN CHAR(1) NOT NULL DEFAULT 'N',
    mem_staffDate DATETIME DEFAULT NULL,
    mem_sessionkey VARCHAR(50) NOT NULL DEFAULT '0',
    mem_loginCnt INT NOT NULL DEFAULT 0,
    mem_loginFailCnt INT DEFAULT 0,
    mem_userIP VARCHAR(128) DEFAULT NULL,
    mem_lastLogin DATETIME DEFAULT NULL,
    mem_loginAppDate DATETIME DEFAULT NULL,
    mem_loginAppVersion VARCHAR(10) DEFAULT NULL,
    mem_dietAppUseYN CHAR(1) NOT NULL DEFAULT 'N',
    mem_regDate DATETIME NOT NULL,
    mem_udtDate DATETIME NOT NULL,
    mbo_code INT NOT NULL DEFAULT 0,
    mem_gubun CHAR(1) NOT NULL DEFAULT 'J',
    mem_site VARCHAR(20) DEFAULT '',
    mem_dropDesc TEXT DEFAULT NULL,
    mem_join_path CHAR(4) DEFAULT '',
    cst_service VARCHAR(30) DEFAULT '',
    cst_channel VARCHAR(30) DEFAULT '',
    mem_pwd_noticeDate DATETIME DEFAULT NULL,
    mem_dormantYN CHAR(1) NOT NULL DEFAULT 'N',
    mem_dormantDate DATETIME DEFAULT NULL,
    except_program CHAR(1) DEFAULT NULL,
    only_machineYN CHAR(1) DEFAULT 'N',
    micro_firstYN CHAR(1) DEFAULT 'N',
    mem_under14YN CHAR(1) DEFAULT 'N',
    mem_certCi VARCHAR(200) DEFAULT NULL,
    mem_certDi VARCHAR(200) DEFAULT NULL,
    mem_dormantMailYN CHAR(1) DEFAULT NULL,
    mem_dormantMailDate DATETIME DEFAULT NULL,
    mem_dropMailYN CHAR(1) DEFAULT NULL,
    mem_dropMailDate DATETIME DEFAULT NULL,
    mem_dropDeferYN CHAR(1) DEFAULT 'N',
    mem_dropDeferDate DATETIME DEFAULT NULL,
    mem_lockYN CHAR(1) DEFAULT 'N',
    mem_lockDate DATETIME DEFAULT NULL,
    mem_activityDate DATETIME DEFAULT NULL,
    PRIMARY KEY (idx),
    UNIQUE KEY j2t_member_mem_id_key (mem_id),
    INDEX idx_mem_id (mem_id),
    INDEX idx_mem_name_enc (mem_name_enc),
    INDEX idx_mem_nickname (mem_nickname),
    INDEX idx_mem_dropYN (mem_dropYN),
    INDEX idx_mem_grade (mem_grade),
    INDEX idx_mem_loginAppDate (mem_loginAppDate),
    INDEX idx_mem_regDate (mem_regDate),
    INDEX idx_mem_dormantYN (mem_dormantYN)
) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- 샘플 회원 데이터 삽입
INSERT INTO j2t_member (mem_id, mem_nickname, mem_email, mem_dropYN, mem_grade, mem_regDate, mem_udtDate) VALUES
    ('user001', '홍길동', 'hong@example.com', 'N', 'J', '2024-01-15 00:00:00', '2024-01-15 00:00:00'),
    ('user002', '김철수', 'kim@example.com', 'N', 'S', '2024-02-20 00:00:00', '2024-02-20 00:00:00'),
    ('user003', '이영희', 'lee@example.com', 'Y', 'J', '2024-03-10 00:00:00', '2024-03-15 00:00:00'),
    ('user004', '박민수', 'park@example.com', 'N', 'J', NOW(), NOW()),
    ('user005', '최지영', 'choi@example.com', 'N', 'S', NOW(), NOW())
ON DUPLICATE KEY UPDATE
    mem_nickname = VALUES(mem_nickname),
    mem_email = VALUES(mem_email);
