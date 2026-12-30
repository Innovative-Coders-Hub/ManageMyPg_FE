export function formatRoomName(roomName) {
  if (roomName === null || roomName === undefined) return 'Room'
  const trimmed = String(roomName).trim()
  if (!trimmed) return 'Room'
  return /\broom\b/i.test(trimmed) ? trimmed : `Room ${trimmed}`
}
