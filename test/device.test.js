// Device detection for setup help: iPhone, iPad (which reports itself as a Mac), Android, computer.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { device } from '../js/device.js';

test('device detection', () => {
  assert.equal(device('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)', 5), 'ios');
  assert.equal(device('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit Safari', 5), 'ios');
  assert.equal(device('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit Safari', 0), 'desktop');
  assert.equal(device('Mozilla/5.0 (Linux; Android 15; Pixel 9) Chrome/140', 5), 'android');
  assert.equal(device('Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/140', 0), 'desktop');
});
