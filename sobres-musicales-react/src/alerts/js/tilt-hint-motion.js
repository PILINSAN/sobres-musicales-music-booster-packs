export const DEFAULT_TILT_HINT_TEXT = 'Mueve el celular para cambiar'

export function normalizeTiltHintText(text) {
  if (typeof text !== 'string') return DEFAULT_TILT_HINT_TEXT
  const trimmed = text.trim()
  return trimmed.length > 0 ? trimmed : DEFAULT_TILT_HINT_TEXT
}