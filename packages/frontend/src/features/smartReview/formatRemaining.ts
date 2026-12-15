/** ミリ秒を「m:ss」にする。 */
export const formatRemaining = (ms: number) => {
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
};

/** 待ち時間を、切り上げた分数にする。1 分未満でも「0 分」とは出さず 1 にする。 */
export const toWaitMinutes = (ms: number) =>
  Math.max(1, Math.ceil(ms / 60_000));
