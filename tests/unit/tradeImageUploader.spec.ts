import { flushPromises, mount } from '@vue/test-utils';
import { afterEach, describe, expect, test, vi } from 'vitest';

import TradeImageUploader from '@/components/trades/TradeImageUploader.vue';

const mocks = vi.hoisted(() => ({
  uploadTradeImage: vi.fn(),
  validateTradeImage: vi.fn(),
}));

vi.mock('@/services/cloudinary/cloudinaryService', () => mocks);

describe('TradeImageUploader', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  test('previews and uploads multiple images one by one', async () => {
    const uploadOrder: string[] = [];
    mocks.uploadTradeImage.mockImplementation(async (file: File, onProgress?: (progress: number) => void) => {
      uploadOrder.push(file.name);
      onProgress?.(60);
      return {
        secureUrl: `https://res.cloudinary.com/demo/image/upload/${file.name}`,
        publicId: `trades/${file.name}`,
      };
    });
    vi.stubGlobal(
      'URL',
      Object.assign(class URLMock {}, {
        createObjectURL: vi.fn((file: File) => `blob:${file.name}`),
        revokeObjectURL: vi.fn(),
      }),
    );

    const wrapper = mount(TradeImageUploader, {
      props: { images: [] },
    });
    const input = wrapper.find('input[type="file"]');
    const element = input.element as HTMLInputElement;
    Object.defineProperty(element, 'files', {
      configurable: true,
      value: [
        new File(['a'], 'first.png', { type: 'image/png' }),
        new File(['b'], 'second.webp', { type: 'image/webp' }),
      ],
    });

    await input.trigger('change');
    await flushPromises();

    expect(uploadOrder).toEqual(['first.png', 'second.webp']);
    expect(wrapper.emitted('uploaded')).toHaveLength(2);
    expect(wrapper.emitted('uploadState')?.at(-1)?.[0]).toEqual({ uploading: false, failed: 0 });
  });

  test('retains a failed upload for retry and never emits it as saved', async () => {
    mocks.uploadTradeImage.mockRejectedValue(new Error('cloudinary/network-error'));
    vi.stubGlobal(
      'URL',
      Object.assign(class URLMock {}, {
        createObjectURL: vi.fn(() => 'blob:first'),
        revokeObjectURL: vi.fn(),
      }),
    );

    const wrapper = mount(TradeImageUploader, {
      props: { images: [] },
    });
    const input = wrapper.find('input[type="file"]');
    Object.defineProperty(input.element, 'files', {
      configurable: true,
      value: [new File(['a'], 'first.png', { type: 'image/png' })],
    });

    await input.trigger('change');
    await flushPromises();
    expect(mocks.uploadTradeImage).toHaveBeenCalledOnce();
    await vi.waitFor(() => expect(wrapper.text()).toContain('Échec réseau'));

    expect(wrapper.emitted('uploaded')).toBeUndefined();
    expect(wrapper.emitted('uploadState')?.at(-1)?.[0]).toEqual({ uploading: false, failed: 1 });
  });
});
