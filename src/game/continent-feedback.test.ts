import { describe, expect, it } from 'vitest';

import { invalidContinentReason } from './continent-feedback';

const center = { r: 1, c: 1 };

describe('invalid continent feedback', () => {
  it('reports Pacific-only reachability', () => {
    expect(invalidContinentReason([
      [1, 1, 9],
      [1, 2, 9],
      [9, 9, 9],
    ], center)).toBe('This tile reaches the Pacific, but not the Atlantic.');
  });

  it('reports Atlantic-only reachability', () => {
    expect(invalidContinentReason([
      [9, 9, 9],
      [9, 2, 1],
      [9, 1, 1],
    ], center)).toBe('This tile reaches the Atlantic, but not the Pacific.');
  });

  it('reports when neither ocean is reachable', () => {
    expect(invalidContinentReason([
      [9, 9, 9],
      [9, 2, 9],
      [9, 9, 9],
    ], center)).toBe('This tile has no descending path to either ocean.');
  });
});
