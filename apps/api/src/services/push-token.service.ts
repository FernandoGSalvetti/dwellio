import type { PushTokenResponseDto } from '@dwellio/shared';
import type { PushTokenRepository } from '../repositories/push-token.repository.js';

export class PushTokenService {
  constructor(private readonly pushTokenRepository: PushTokenRepository) {}

  public async registerToken(
    userId: string,
    expoPushToken: string,
  ): Promise<PushTokenResponseDto> {
    const record = await this.pushTokenRepository.upsert(userId, expoPushToken);
    return {
      id: record.id,
      expoPushToken: record.expoPushToken,
    };
  }
}
