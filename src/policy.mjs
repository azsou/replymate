// Pure decisions only. No DOM, network, storage or provider credentials.
export function draftAction(s = {}) {
  if (s.userGesture !== true || s.targetCount !== 1 || s.sameTarget !== true || s.editable !== true) return 'stop';
  if (s.composing !== false || s.empty !== true) return 'preserve-draft';
  return 'offer-insert';
}
export function cropAction(s = {}) {
  if (s.cancelled !== false || s.sameTab !== true || s.currentCapture !== true) return 'discard';
  if (s.cropped !== true || s.previewed !== true || s.confirmed !== true || s.sameProvider !== true || s.authorized !== true) return 'no-request';
  return 'ready-for-cropped-request';
}
