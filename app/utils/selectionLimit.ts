export const SELECTION_LIMIT_ERROR = 'Enter a whole number between 1 and 5000, or leave empty for no limit.'

/** null = no limit, undefined = invalid input. */
export function parseSelectionLimit(input: string): number | null | undefined {
  const value = input.trim()
  if (!value) return null
  const limit = Number(value)
  return Number.isInteger(limit) && limit >= 1 && limit <= 5000 ? limit : undefined
}
