import { beforeEach, describe, expect, it } from 'vitest';
import { shouldEnableDebugConsole } from './debugConsole';

const STORAGE_KEY = 'drafttool.eruda';

describe('shouldEnableDebugConsole', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('enables and remembers the console for ?eruda=1', () => {
    expect(shouldEnableDebugConsole('?eruda=1')).toBe(true);
    expect(window.localStorage.getItem(STORAGE_KEY)).toBe('1');
  });

  it('treats a bare ?eruda flag and common truthy values as enabled', () => {
    expect(shouldEnableDebugConsole('?eruda')).toBe(true);
    window.localStorage.clear();
    expect(shouldEnableDebugConsole('?eruda=true')).toBe(true);
    window.localStorage.clear();
    expect(shouldEnableDebugConsole('?eruda=on')).toBe(true);
  });

  it('disables and forgets the console for ?eruda=0', () => {
    window.localStorage.setItem(STORAGE_KEY, '1');

    expect(shouldEnableDebugConsole('?eruda=0')).toBe(false);
    expect(window.localStorage.getItem(STORAGE_KEY)).toBeNull();
  });

  it('stays enabled after the query string is dropped', () => {
    window.localStorage.setItem(STORAGE_KEY, '1');
    expect(shouldEnableDebugConsole('')).toBe(true);
  });

  it('stays disabled by default', () => {
    expect(shouldEnableDebugConsole('')).toBe(false);
  });
});
