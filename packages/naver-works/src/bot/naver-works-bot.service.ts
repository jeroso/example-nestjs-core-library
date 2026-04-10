import { Injectable, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import JSONbig from 'json-bigint';

import { NaverWorksAuthService } from '../auth/naver-works-auth.service';
import { NaverWorksModuleOptions } from '../interfaces/naver-works-options.interface';
import { BotMessageContent, BotSendMessageResponse } from '../interfaces/bot.interface';

/**
 * NAVER WORKS Bot API Service
 * 봇 메시지 전송 및 관리 API를 제공합니다.
 */
@Injectable()
export class NaverWorksBotService {
  private readonly logger = new Logger(NaverWorksBotService.name);
  private readonly apiBaseUrl: string;
  private readonly jsonBigParser = JSONbig({ storeAsString: true });

  constructor(
    private readonly httpService: HttpService,
    private readonly authService: NaverWorksAuthService,
    options: NaverWorksModuleOptions,
  ) {
    this.apiBaseUrl = options.apiBaseUrl || 'https://www.worksapis.com';
  }

  /**
   * 봇 채널 메시지 전송
   * 특정 채널에 봇 자격으로 메시지를 전송합니다.
   * @param botId 봇 ID
   * @param channelId 채널 ID
   * @param content 보낼 메시지 컨텐츠
   * @returns 전송 결과
   */
  async sendMessageToChannel(
    botId: number,
    channelId: string,
    content: BotMessageContent,
  ): Promise<BotSendMessageResponse> {
    const accessToken = await this.authService.getAccessToken();
    const url = `${this.apiBaseUrl}/v1.0/bots/${botId}/channels/${encodeURIComponent(channelId)}/messages`;

    try {
      const response = await firstValueFrom(
        this.httpService.post<BotSendMessageResponse>(
          url,
          { content },
          {
            headers: {
              Authorization: `Bearer ${accessToken}`,
              'Content-Type': 'application/json',
            },
            transformResponse: [(data) => (data ? this.jsonBigParser.parse(data) : {})],
          },
        ),
      );

      this.logger.log(`Sent bot message to channel ${channelId} through bot ${botId}`);
      return response.data;
    } catch (error: any) {
      this.logger.error(`Failed to send bot message to channel ${channelId}`, error.response?.data);
      throw new Error(
        `Failed to send bot message to channel ${channelId}: ${
          error.response?.data?.error || error.response?.data?.message || error.message
        }`,
      );
    }
  }

  /**
   * 봇 사용자 메시지 전송
   * 특정 사용자에게 봇 자격으로 메시지를 전송합니다.
   * @param botId 봇 ID
   * @param userId 사용자 ID
   * @param content 보낼 메시지 컨텐츠
   * @returns 전송 결과
   */
  async sendMessageToUser(
    botId: number,
    userId: string,
    content: BotMessageContent,
  ): Promise<BotSendMessageResponse> {
    const accessToken = await this.authService.getAccessToken();
    const url = `${this.apiBaseUrl}/v1.0/bots/${botId}/users/${encodeURIComponent(userId)}/messages`;

    try {
      const response = await firstValueFrom(
        this.httpService.post<BotSendMessageResponse>(
          url,
          { content },
          {
            headers: {
              Authorization: `Bearer ${accessToken}`,
              'Content-Type': 'application/json',
            },
            transformResponse: [(data) => (data ? this.jsonBigParser.parse(data) : {})],
          },
        ),
      );

      this.logger.log(`Sent bot message to user ${userId} through bot ${botId}`);
      return response.data;
    } catch (error: any) {
      this.logger.error(`Failed to send bot message to user ${userId}`, error.response?.data);
      throw new Error(
        `Failed to send bot message to user ${userId}: ${
          error.response?.data?.error || error.response?.data?.message || error.message
        }`,
      );
    }
  }
}
