import { expect, it } from 'vitest';
import { memo } from '@/lib/memo';

it('nhớ tới khi hết hạn, không nhớ lỗi và dữ liệu không được phép giữ', async () => {
  let calls = 0;
  let clock = 0;
  const get = memo(async (k) => (++calls, k === 'loi' ? null : { value: k, keep: k !== 'google' }), 100, () => clock);
  expect([await get('a'), await get('a'), calls]).toEqual(['a', 'a', 1]);
  clock = 100;
  expect([await get('a'), calls]).toEqual(['a', 2]);
  expect([await get('loi'), await get('loi'), calls]).toEqual([null, null, 4]);
  expect([await get('google'), await get('google'), calls]).toEqual(['google', 'google', 6]);
});
