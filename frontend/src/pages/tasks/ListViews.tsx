import type { Task } from '@/types/tasks'
import { addDays, daysBetween, formatTaskDate, monthShort, WEEKDAY_INITIALS, WEEKDAY_SHORT_NAMES, weekdayOf } from './taskDates'
import { TaskNode, TaskTitle } from './TaskNode'
import { groupByDate } from './tasksModel'

interface UpcomingViewProps {
  upcoming: Task[]
  recurring: Task[]
  today: string
  pop: string | null
  onToggle: (task: Task) => void
  onOpen: (task: Task) => void
}

/** Aba Próximas (design "Tarefas UX"): agrupadas por dia com etiqueta de calendário e as recorrentes. */
export function UpcomingView({ upcoming, recurring, today, pop, onToggle, onOpen }: UpcomingViewProps) {
  const tomorrow = addDays(today, 1)
  const todayWeekday = weekdayOf(today)

  return (
    <>
      {upcoming.length === 0 ? (
        <p className="rounded-3xl bg-card px-5 py-[22px] text-center text-[15px] font-bold text-muted-foreground">
          Nenhuma tarefa com data futura.
        </p>
      ) : (
        groupByDate(upcoming).map((group) => {
          const isTomorrow = group.date === tomorrow
          const sub = isTomorrow ? 'amanhã' : group.date.slice(5, 7) !== today.slice(5, 7) ? monthShort(group.date) : ''
          return (
            <div key={group.date} className="grid grid-cols-[44px_minmax(0,1fr)] items-start gap-2.5">
              <div className="flex flex-col items-center pt-[9px]" aria-label={formatTaskDate(group.date, today)}>
                <span
                  className={`text-xs font-black tracking-[.6px] uppercase ${isTomorrow ? 'text-primary' : 'text-muted-foreground'}`}
                >
                  {WEEKDAY_SHORT_NAMES[weekdayOf(group.date)]}
                </span>
                <span className="text-[26px] leading-[1.1] font-black tracking-[-0.5px] tabular-nums">
                  {Number(group.date.slice(8))}
                </span>
                <span className="text-xs font-extrabold text-muted-foreground">{sub}</span>
              </div>
              <ul aria-label={formatTaskDate(group.date, today)} className="flex flex-col rounded-[22px] bg-card px-1.5">
                {group.items.map((task, index) => (
                  <li key={task.id} className={`flex items-stretch ${index ? 'border-t border-line' : ''}`}>
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={task.done}
                      aria-label={`${task.done ? 'Desfazer' : 'Concluir'}: ${task.title}`}
                      onClick={() => onToggle(task)}
                      className="flex min-h-[60px] w-[46px] flex-none items-center justify-center"
                    >
                      <TaskNode done={task.done} pop={pop === task.id} />
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpen(task)}
                      className="flex min-h-[60px] min-w-0 flex-1 items-center gap-2.5 py-2 pr-3 pl-0.5 text-left"
                    >
                      <span className="min-w-0 flex-1">
                        <TaskTitle title={task.title} done={task.done} />
                      </span>
                      {task.time && (
                        <span className="flex-none text-[15px] font-extrabold text-muted-foreground tabular-nums">{task.time}</span>
                      )}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )
        })
      )}

      {recurring.length > 0 && (
        <section className="flex flex-col gap-3 pt-2">
          <div className="flex flex-col gap-0.5 px-1">
            <h2 className="text-[22px] font-black tracking-[-0.3px]">Recorrentes</h2>
            <span className="text-sm font-bold text-muted-foreground">Aparecem em Hoje nos dias marcados.</span>
          </div>
          <ul aria-label="Recorrentes" className="flex flex-col rounded-3xl bg-card">
            {recurring.map((task, index) => (
              <li key={task.id} className={index ? 'border-t border-line' : ''}>
                <button
                  type="button"
                  onClick={() => onOpen(task)}
                  className="flex min-h-[76px] w-full items-center gap-3 py-3 pr-3.5 pl-[18px] text-left"
                >
                  <span className="flex min-w-0 flex-1 flex-col gap-2">
                    <span className="text-[17px] leading-[1.35] font-extrabold">{task.title}</span>
                    <span className="flex gap-1" aria-label={`Dias: ${(task.repeat ?? []).map((d) => WEEKDAY_SHORT_NAMES[d]).join(', ')}`}>
                      {WEEKDAY_INITIALS.map((initial, weekday) => {
                        const on = task.repeat?.includes(weekday) ?? false
                        const isToday = weekday === todayWeekday
                        return (
                          <span
                            key={weekday}
                            aria-hidden
                            className={`flex size-6 items-center justify-center rounded-full text-[11px] font-black ${on ? 'bg-primary-soft text-primary-strong' : 'text-subtle'}`}
                            style={{
                              boxShadow: isToday ? `inset 0 0 0 1.5px var(${on ? '--primary' : '--border'})` : 'none',
                            }}
                          >
                            {initial}
                          </span>
                        )
                      })}
                    </span>
                  </span>
                  <span className={`flex-none text-base font-extrabold tabular-nums ${task.time ? 'text-ink-2' : 'text-subtle'}`}>
                    {task.time ?? 'sem horário'}
                  </span>
                  <span
                    aria-hidden
                    className="mr-1 size-2 flex-none rotate-45 border-t-[2.5px] border-r-[2.5px] border-subtle"
                  />
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  )
}

interface OverdueViewProps {
  overdue: Task[]
  today: string
  busyId: string | null
  pop: string | null
  onToggle: (task: Task) => void
  onOpen: (task: Task) => void
  onToToday: (task: Task) => void
}

/** Aba Atrasadas (design "Tarefas UX"): quanto tempo venceu e "Para hoje" em 1 toque. */
export function OverdueView({ overdue, today, busyId, pop, onToggle, onOpen, onToToday }: OverdueViewProps) {
  if (overdue.length === 0) {
    return (
      <div className="flex min-h-16 items-center gap-3 rounded-[22px] bg-card px-5">
        <span className="flex size-7 flex-none items-center justify-center rounded-full bg-primary text-[15px] font-black text-primary-foreground">
          ✓
        </span>
        <span className="text-base font-extrabold">Nenhuma tarefa atrasada.</span>
      </div>
    )
  }

  return (
    <>
      <p className="px-1 text-sm leading-[1.4] font-bold text-muted-foreground">Ficam aqui até você concluir ou trazer para hoje.</p>
      <ul aria-label="Atrasadas" className="flex flex-col rounded-3xl bg-card pr-1 pl-2">
        {overdue.map((task, index) => {
          const date = task.date as string
          const days = daysBetween(date, today)
          const sub =
            days === 1
              ? `Venceu ontem${task.time ? ` · ${task.time}` : ''}`
              : `Venceu há ${days} dias · ${formatTaskDate(date, today)}`
          return (
            <li key={task.id} className={`flex items-center gap-1 pr-2 ${index ? 'border-t border-line' : ''}`}>
              <button
                type="button"
                role="checkbox"
                aria-checked={task.done}
                aria-label={`Concluir: ${task.title}`}
                disabled={busyId === task.id}
                onClick={() => onToggle(task)}
                className="flex min-h-[68px] w-[46px] flex-none items-center justify-center"
              >
                <TaskNode done={task.done} tone="late" pop={pop === task.id} />
              </button>
              <button
                type="button"
                onClick={() => onOpen(task)}
                className="flex min-h-[68px] min-w-0 flex-1 flex-col justify-center gap-px px-1 py-2 text-left"
              >
                <span className="text-[17px] leading-[1.35] font-extrabold [overflow-wrap:anywhere]">{task.title}</span>
                <span className="text-[13px] font-bold text-warning-strong">{sub}</span>
              </button>
              <button
                type="button"
                disabled={busyId === task.id}
                onClick={() => onToToday(task)}
                className="h-11 flex-none rounded-[14px] border-[1.5px] border-primary bg-card px-3 text-sm font-black text-primary disabled:opacity-60"
              >
                Para hoje
              </button>
            </li>
          )
        })}
      </ul>
    </>
  )
}
