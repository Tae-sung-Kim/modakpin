type Input = { receivedIds: string[]; totalCount: number; dbIds: string[] };

/**
 * 응답에서 사라진 캠핑장의 id를 고른다. 응답이 온전하지 않아 보이면 아무것도 지우지 않는다.
 * receivedIds에는 좌표가 없어 저장하지 않은 캠핑장도 넣어야 한다.
 */
export function planDeletions({ receivedIds, totalCount, dbIds }: Input) {
  const received = new Set(receivedIds);
  if (received.size !== totalCount) {
    return { ids: [], skipped: `받은 수 ${received.size}, totalCount ${totalCount}` };
  }
  if (received.size < dbIds.length * 0.9) {
    return { ids: [], skipped: `받은 수 ${received.size}, DB ${dbIds.length}건의 90% 미만` };
  }
  return { ids: dbIds.filter((id) => !received.has(id)), skipped: null };
}
