export const BOARD_COLUMN_COUNT = 4

export function columnContainerId(columnIndex: number): string {
  return `board-column-${columnIndex}`
}

export function parseColumnContainerId(id: string): number | null {
  const match = /^board-column-(\d+)$/.exec(id)
  return match ? Number(match[1]) : null
}
