export interface PushMessage {
  to: string;
  title: string;
  body: string;
  data: {
    taskId: string;
    householdId: string;
  };
}

export interface PushProvider {
  send(messages: PushMessage[]): Promise<void>;
}

export type FetchLike = typeof fetch;

const EXPO_PUSH_ENDPOINT = 'https://exp.host/--/api/v2/push/send';

export class ExpoPushProvider implements PushProvider {
  constructor(
    private readonly fetchFn: FetchLike = fetch,
    private readonly endpoint: string = EXPO_PUSH_ENDPOINT,
  ) {}

  public async send(messages: PushMessage[]): Promise<void> {
    if (messages.length === 0) {
      return;
    }

    const response = await this.fetchFn(this.endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(messages),
    });

    if (!response.ok) {
      throw new Error(
        `Expo Push Service returned HTTP ${response.status}`,
      );
    }
  }
}
