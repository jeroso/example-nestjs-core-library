#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

// 패키지 디렉토리
const packagesDir = path.join(__dirname, '../packages');
const readmePath = path.join(__dirname, '../README.md');

// 모든 패키지의 버전 정보 가져오기
const packages = fs.readdirSync(packagesDir).filter(dir => {
  const pkgPath = path.join(packagesDir, dir, 'package.json');
  return fs.existsSync(pkgPath);
});

const versions = {};
packages.forEach(dir => {
  const pkgPath = path.join(packagesDir, dir, 'package.json');
  const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
  versions[pkg.name] = pkg.version;
});

// README.md 읽기
let readme = fs.readFileSync(readmePath, 'utf8');

// 버전 업데이트 및 링크 수정
Object.entries(versions).forEach(([name, version]) => {
  const packageName = name.split('/')[1]; // @example-core/auth -> auth

  const badgeUrl = `https://img.shields.io/badge/v${version}-green`;
  const packageUrl = `https://github.com/your-org/example-nestjs-core/pkgs/npm/${packageName}`;

  // 패키지 이름과 링크 패턴 수정
  const namePattern = new RegExp(
    `\\[${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\]\\([^)]+\\)`,
    'g'
  );
  readme = readme.replace(namePattern, `[${name}](${packageUrl})`);

  // 버전 뱃지 패턴 수정
  const versionPattern = new RegExp(
    `(\\| \\[${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\]\\([^)]+\\)\\s*\\|\\s*)[^|]+(\\s*\\|)`,
    'g'
  );
  readme = readme.replace(versionPattern, `$1![Version](${badgeUrl})$2`);
});

// README.md 저장
fs.writeFileSync(readmePath, readme);

console.log('✅ README.md package versions updated:');
Object.entries(versions).forEach(([name, version]) => {
  console.log(`   ${name}: v${version}`);
});