/** null = no limit, undefined = invalid input. */
export function parseSelectionLimit(input: string): number | null | undefined {
  const value = input.trim()
  if (!value) return null
  const limit = Number(value)
  return Number.isInteger(limit) && limit >= 1 && limit <= 5000 ? limit : undefined
}
