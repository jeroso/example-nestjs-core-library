import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SecurityModule } from '@example-core/server';

import { CryptoTestController } from './crypto-test.controller';

@Module({
  imports: [
    SecurityModule.forRootAsync({
      useFactory: (configService: ConfigService) => {
        const secretKey = configService.get<string>('CRYPTO_SECRET_KEY');
        if (!secretKey) {
          throw new Error('CRYPTO_SECRET_KEY environment variable is required');
        }
        return {
          crypto: {
            secretKey,
          },
        };
      },
      inject: [ConfigService],
    }),
  ],
  controllers: [CryptoTestController],
})
export class CryptoTestModule {}
