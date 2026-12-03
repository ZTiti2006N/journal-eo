import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { uploadTradeImage, validateTradeImage } from '@/services/cloudinary/cloudinaryService';

class MockXMLHttpRequest {
  static instances: MockXMLHttpRequest[] = [];

  upload = {
    addEventListener: (type: string, listener: EventListenerOrEventListenerObject) => {
      if (type === 'progress') {
        this.progressListener = listener;
      }
    },
  };
  timeout = 0;
  status = 200;
  responseText = '';
  method = '';
  url = '';
  body: XMLHttpRequestBodyInit | Document | null = null;
  progressListener: EventListenerOrEventListenerObject | null = null;
  private readonly listeners = new Map<string, EventListenerOrEventListenerObject>();

  constructor() {
    MockXMLHttpRequest.instances.push(this);
  }

  open(method: string, url: string): void {
    this.method = method;
    this.url = url;
  }

  addEventListener(type: string, listener: EventListenerOrEventListenerObject): void {
    this.listeners.set(type, listener);
  }

  send(body: XMLHttpRequestBodyInit | Document | null): void {
    this.body = body;
  }

  emit(type: string): void {
    const listener = this.listeners.get(type);
    if (typeof listener === 'function') {
      listener(new Event(type));
    } else {
      listener?.handleEvent(new Event(type));
    }
  }

  emitProgress(loaded: number, total: number): void {
    const event = new ProgressEvent('progress', { lengthComputable: true, loaded, total });
    const listener = this.progressListener;
    if (typeof listener === 'function') {
      listener(event);
    } else {
      listener?.handleEvent(event);
    }
  }
}

function createFile(name = 'chart.png', type = 'image/png', size = 10): File {
  return new File([new Uint8Array(size)], name, { type });
}

describe('Cloudinary trade image upload', () => {
  beforeEach(() => {
    MockXMLHttpRequest.instances = [];
    vi.stubEnv('VITE_CLOUDINARY_CLOUD_NAME', 'qogu1gsv');
    vi.stubEnv('VITE_CLOUDINARY_UPLOAD_PRESET', 'trade-captures');
    vi.stubGlobal('XMLHttpRequest', MockXMLHttpRequest);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  test('accepts JPG, JPEG, PNG and WEBP, and rejects other formats', () => {
    expect(() => validateTradeImage(createFile('setup.JPG', 'image/jpeg'))).not.toThrow();
    expect(() => validateTradeImage(createFile('setup.jpeg', 'image/jpeg'))).not.toThrow();
    expect(() => validateTradeImage(createFile('setup.png'))).not.toThrow();
    expect(() => validateTradeImage(createFile('setup.webp', 'image/webp'))).not.toThrow();
    expect(() => validateTradeImage(createFile('setup.gif', 'image/gif'))).toThrow('cloudinary/unsupported-image-type');
  });

  test('enforces the five-megabyte file limit', () => {
    const oversizedImage = createFile('large.png', 'image/png', 5 * 1024 * 1024 + 1);
    expect(() => validateTradeImage(oversizedImage)).toThrow('cloudinary/image-size-limit');
  });

  test('uses the unsigned preset, returns secure_url and reports upload progress', async () => {
    const progress: number[] = [];
    const upload = uploadTradeImage(createFile(), (value) => progress.push(value));
    const request = MockXMLHttpRequest.instances[0]!;

    expect(request.method).toBe('POST');
    expect(request.url).toBe('https://api.cloudinary.com/v1_1/qogu1gsv/image/upload');
    expect(request.body).toBeInstanceOf(FormData);
    if (!(request.body instanceof FormData)) {
      throw new Error('Expected an unsigned multipart upload body.');
    }
    const formData = request.body;
    expect([...formData.keys()].sort()).toEqual(['file', 'upload_preset']);
    expect(formData.get('upload_preset')).toBe('trade-captures');

    request.emitProgress(50, 100);
    request.responseText = JSON.stringify({
      secure_url: 'https://res.cloudinary.com/qogu1gsv/image/upload/v1234/users/user-1/trade-images/upload-id.png',
      public_id: 'users/user-1/trade-images/upload-id',
    });
    request.emit('load');

    await expect(upload).resolves.toEqual({
      secureUrl: 'https://res.cloudinary.com/qogu1gsv/image/upload/v1234/users/user-1/trade-images/upload-id.png',
      publicId: 'users/user-1/trade-images/upload-id',
    });
    expect(progress).toEqual([50, 100]);
  });

  test('rejects insecure or malformed Cloudinary responses and HTTP failures', async () => {
    const malformedUpload = uploadTradeImage(createFile());
    const malformedRequest = MockXMLHttpRequest.instances[0]!;
    malformedRequest.responseText = JSON.stringify({
      secure_url: 'https://example.com/image.png',
      public_id: 'users/user-1/trade-images/upload-id',
    });
    malformedRequest.emit('load');
    await expect(malformedUpload).rejects.toThrow('cloudinary/invalid-response');

    const failedUpload = uploadTradeImage(createFile());
    const failedRequest = MockXMLHttpRequest.instances[1]!;
    failedRequest.status = 400;
    failedRequest.emit('load');
    await expect(failedUpload).rejects.toThrow('cloudinary/upload-failed-400');
  });

  test('surfaces network failures so the uploader can offer a retry', async () => {
    const upload = uploadTradeImage(createFile());
    MockXMLHttpRequest.instances[0]!.emit('error');

    await expect(upload).rejects.toThrow('cloudinary/network-error');
  });
});
