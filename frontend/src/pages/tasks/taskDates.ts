/** Limite aprovado (docs/regras-negocio.md → Módulo Tarefas), igual ao do backend. */
export const TASK_TITLE_MAX = 120

/** "2026-11-26" + 1 → "2026-11-27" (dias de calendário, sem fuso). */
export function addDays(day: string, delta: number): string {
  const date = new Date(`${day}T00:00:00Z`)
  date.setUTCDate(date.getUTCDate() + delta)
  return date.toISOString().slice(0, 10)
}

const shortDate = new Intl.DateTimeFormat('pt-BR', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
})

/** Data de uma tarefa em relação a hoje: "Hoje", "Amanhã", "Ontem" ou "sex., 28 de nov.". */
export function formatTaskDate(date: string, today: string): string {
  if (date === today) return 'Hoje'
  if (date === addDays(today, 1)) return 'Amanhã'
  if (date === addDays(today, -1)) return 'Ontem'
  return shortDate.format(new Date(`${date}T00:00:00Z`))
}

/** Dias da semana, 0 = domingo (mesma numeração da API). */
export const WEEKDAY_NAMES = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado']
export const WEEKDAY_INITIALS = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S']
const WEEKDAY_SHORT = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb']

/** [1, 3, 5] → "seg · qua · sex"; todos → "Todo dia". */
export function formatRepeat(repeat: number[]): string {
  if (repeat.length === 7) return 'Todo dia'
  return repeat.map((weekday) => WEEKDAY_SHORT[weekday]).join(' · ')
}

/** Dias inteiros de `from` até `to` (dias de calendário). */
export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000)
}

/** Dia da semana (0 = domingo) de um dia "AAAA-MM-DD". */
export function weekdayOf(day: string): number {
  return new Date(`${day}T00:00:00Z`).getUTCDay()
}

export const WEEKDAY_SHORT_NAMES = WEEKDAY_SHORT
const MONTH_SHORT = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']

/** "2026-12-01" → "dez" */
export function monthShort(day: string): string {
  return MONTH_SHORT[Number(day.slice(5, 7)) - 1]
}

/** [1, 3, 5] → "Seg, qua e sex" (resumo do painel). */
export function repeatSentence(repeat: number[]): string {
  if (repeat.length === 7) return 'Todo dia'
  const names = repeat.map((weekday) => WEEKDAY_SHORT[weekday])
  const text = names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} e ${names[names.length - 1]}`
  return text.charAt(0).toUpperCase() + text.slice(1)
}
