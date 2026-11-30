import type { Task } from '@/types/tasks'
import { timeToMinute } from '@/utils/clock'

/**
 * Funções puras da tela Tarefas (design "Tarefas UX").
 * Regras em docs/regras-negocio.md → Módulo Tarefas.
 */

/** "O que era do dia" (conta para o dia ficar verde): recorrentes de hoje e avulsas com a data de hoje. */
export function isPlanned(task: Task, today: string): boolean {
  return task.repeat !== null || task.date === today
}

const timeKey = (task: Task) => (task.time ? timeToMinute(task.time) : 24 * 60)

export interface TodayModel {
  /** Tarefas de Hoje com horário, por horário (linha "Seu dia"). */
  timed: Task[]
  /** Sem horário: primeiro as que contam para o dia, depois as sem data ("A qualquer hora"). */
  untimed: Task[]
  /** O que era do dia, na ordem da tela (quadradinhos do cartão). */
  planned: Task[]
  plannedDone: number
  allDone: boolean
  /** Próxima com horário ainda não feita (a partir de agora). */
  next: Task | null
}

export function buildToday(tasks: Task[], today: string, nowMinute: number): TodayModel {
  const timed = tasks.filter((t) => t.time).sort((a, b) => timeKey(a) - timeKey(b))
  const rank = (t: Task) => (isPlanned(t, today) ? 0 : 1)
  const untimed = tasks.filter((t) => !t.time).sort((a, b) => rank(a) - rank(b))
  const planned = [...timed, ...untimed].filter((t) => isPlanned(t, today))
  const plannedDone = planned.filter((t) => t.done).length
  return {
    timed,
    untimed,
    planned,
    plannedDone,
    allDone: planned.length > 0 && plannedDone === planned.length,
    next: timed.find((t) => !t.done && timeKey(t) >= nowMinute) ?? null,
  }
}

/** Em Hoje, a tarefa com horário vencido e não feita fica laranja (só vira atrasada amanhã). */
export function isLate(task: Task, nowMinute: number): boolean {
  return !task.done && task.time !== null && timeToMinute(task.time) < nowMinute
}

/** Próximas agrupadas por dia (a lista já vem ordenada por data e horário). */
export function groupByDate(tasks: Task[]): { date: string; items: Task[] }[] {
  const groups: { date: string; items: Task[] }[] = []
  for (const task of tasks) {
    const last = groups[groups.length - 1]
    if (last && last.date === task.date) last.items.push(task)
    else groups.push({ date: task.date as string, items: [task] })
  }
  return groups
}
