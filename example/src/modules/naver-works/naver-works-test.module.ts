import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NaverWorksModule } from '@example-core/naver-works';

import { NaverWorksTestController } from './naver-works-test.controller';

/**
 * 네이버웍스 테스트 모듈
 */
@Module({
  imports: [
    NaverWorksModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        clientId: configService.get('NAVER_WORKS_CLIENT_ID')!,
        clientSecret: configService.get('NAVER_WORKS_CLIENT_SECRET')!,
        serviceAccount: configService.get('NAVER_WORKS_SERVICE_ACCOUNT')!,
        privateKey: configService.get('NAVER_WORKS_PRIVATE_KEY')!,
        domainId: parseInt(configService.get('NAVER_WORKS_DOMAIN_ID')!),
        scopes: configService.get('NAVER_WORKS_SCOPES')!.split(','),
      }),
    }),
  ],
  controllers: [NaverWorksTestController],
})
export class NaverWorksTestModule {}
