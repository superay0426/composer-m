const SEEK_LOCK_MS = 500;
const SEEK_TARGET_TOLERANCE_SECONDS = 0.1;

let pendingSeek: { target: number; expiresAt: number } | null = null;

function clearSeekTimeLock(): void {
  pendingSeek = null;
}

function lockSeekTime(target: number): void {
  pendingSeek = { target, expiresAt: performance.now() + SEEK_LOCK_MS };
}

function lockedSeekTarget(time: number): number | null {
  if (!pendingSeek) return null;
  if (
    performance.now() >= pendingSeek.expiresAt ||
    Math.abs(time - pendingSeek.target) <= SEEK_TARGET_TOLERANCE_SECONDS
  ) {
    clearSeekTimeLock();
    return null;
  }
  return pendingSeek.target;
}

export { clearSeekTimeLock, lockedSeekTarget, lockSeekTime };
