import { describe, expect, it } from 'vitest';

import { isLessonHint } from './lesson-hints';

describe('level-local lesson hints', () => {
  it('provides only the hint required by levels 1 and 6', () => {
    expect(isLessonHint(1, 'survey')).toBe(true);
    expect(isLessonHint(1, 'trail')).toBe(false);
    expect(isLessonHint(6, 'trail')).toBe(true);
    expect(isLessonHint(6, 'survey')).toBe(false);
  });

  it('does not provide free persistent hints on other levels', () => {
    expect(isLessonHint(2, 'survey')).toBe(false);
    expect(isLessonHint(7, 'trail')).toBe(false);
  });
});
