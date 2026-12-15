import { describe, expect, it, vi } from 'vitest';
import { ExpoPushProvider, type FetchLike, type PushMessage } from './expo-push.provider.js';

const sampleMessage: PushMessage = {
  to: 'ExponentPushToken[abc]',
  title: 'Task due soon',
  body: 'Take out trash',
  data: { taskId: 'task-1', householdId: 'home-1' },
};

describe('ExpoPushProvider', () => {
  it('skips HTTP request when messages array is empty', async () => {
    const mockFetch = vi.fn<FetchLike>();
    const provider = new ExpoPushProvider(mockFetch);

    await provider.send([]);
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it('sends POST JSON payload to Expo Push Service on success', async () => {
    const mockFetch = vi.fn<FetchLike>().mockResolvedValue(
      new Response(JSON.stringify({ data: [{ status: 'ok' }] }), { status: 200 }),
    );
    const provider = new ExpoPushProvider(mockFetch);

    await provider.send([sampleMessage]);

    expect(mockFetch).toHaveBeenCalledTimes(1);
    const [url, init] = mockFetch.mock.calls[0] ?? [];
    expect(url).toBe('https://exp.host/--/api/v2/push/send');
    expect(init?.method).toBe('POST');
    expect(init?.body).toBe(JSON.stringify([sampleMessage]));
  });

  it('throws an explicit error when Expo Push Service returns non-2xx or network fails', async () => {
    const httpErrorFetch = vi.fn<FetchLike>().mockResolvedValue(
      new Response('Service Unavailable', { status: 503 }),
    );
    const provider1 = new ExpoPushProvider(httpErrorFetch);
    await expect(provider1.send([sampleMessage])).rejects.toThrowError(/HTTP 503/);

    const networkErrorFetch = vi
      .fn<FetchLike>()
      .mockRejectedValue(new Error('Network down'));
    const provider2 = new ExpoPushProvider(networkErrorFetch);
    await expect(provider2.send([sampleMessage])).rejects.toThrowError(
      'Network down',
    );
  });
});
