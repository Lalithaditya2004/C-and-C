import type { HintKind } from '@/data/shop-catalog';

const LESSON_HINTS: Readonly<Partial<Record<number, HintKind>>> = {
  1: 'survey',
  6: 'trail',
};

/**
 * Lesson hints exist only inside the active level screen. They never enter or
 * leave persistent inventory, so replaying a lesson cannot generate supplies.
 */
export function isLessonHint(levelId: number, hint: HintKind): boolean {
  return LESSON_HINTS[levelId] === hint;
}
