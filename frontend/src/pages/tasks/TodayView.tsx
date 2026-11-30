import type { Task } from '@/types/tasks'
import { minuteToTime, prefersReducedMotion, relativeTime, timeToMinute } from '@/utils/clock'
import { formatRepeat } from './taskDates'
import { TaskNode, TaskTitle } from './TaskNode'
import { isLate, isPlanned, type TodayModel } from './tasksModel'

interface TodayViewProps {
  model: TodayModel
  today: string
  nowMinute: number
  overdueCount: number
  /** Sequência que vale agora (inclui hoje se o dia já está fechado); null enquanto carrega. */
  streak: number | null
  /** Muda a cada dia fechado: dispara a comemoração. */
  burstKey: number
  pop: string | null
  onToggle: (task: Task) => void
  onOpen: (task: Task) => void
  onPlanToday: () => void
  onShowOverdue: () => void
}

/** Aba Hoje (design "Tarefas UX"): cartão do dia, faixa de atrasadas, "Seu dia" e "A qualquer hora". */
export function TodayView(props: TodayViewProps) {
  const { model, overdueCount, onShowOverdue } = props
  const empty = model.timed.length === 0 && model.untimed.length === 0

  return (
    <>
      <DayCard {...props} />

      {overdueCount > 0 && (
        <div className="flex items-center justify-between gap-3 rounded-[18px] bg-warning-soft py-3 pr-3 pl-4">
          <span className="flex min-w-0 flex-col gap-px">
            <span className="text-[15px] font-black text-warning">
              {overdueCount === 1 ? '1 tarefa atrasada' : `${overdueCount} tarefas atrasadas`}
            </span>
            <span className="text-[13px] font-bold text-warning">Conclua ou traga para hoje.</span>
          </span>
          <button
            type="button"
            onClick={onShowOverdue}
            className="h-11 flex-none rounded-xl bg-card px-4 text-sm font-extrabold text-warning"
          >
            Ver
          </button>
        </div>
      )}

      {model.timed.length > 0 && <Timeline {...props} />}

      {model.untimed.length > 0 && (
        <section className="flex flex-col gap-3 pt-1.5">
          <h2 className="px-1 text-[22px] font-black tracking-[-0.3px]">A qualquer hora</h2>
          <ul aria-label="A qualquer hora" className="flex flex-col rounded-3xl bg-card px-2">
            {model.untimed.map((task, index) => {
              const sub = task.repeat ? `↻ ${formatRepeat(task.repeat)}` : task.date === null ? 'Sem data' : ''
              return (
                <li key={task.id} className={`flex items-stretch ${index ? 'border-t border-line' : ''}`}>
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={task.done}
                    aria-label={`${task.done ? 'Desfazer' : 'Concluir'}: ${task.title}`}
                    onClick={() => props.onToggle(task)}
                    className="flex min-h-16 w-12 flex-none items-center justify-center"
                  >
                    <TaskNode done={task.done} pop={props.pop === task.id} />
                  </button>
                  <button
                    type="button"
                    onClick={() => props.onOpen(task)}
                    className="flex min-h-16 min-w-0 flex-1 flex-col justify-center gap-px py-2 pr-3 pl-1 text-left"
                  >
                    <TaskTitle title={task.title} done={task.done} />
                    {sub && <span className="text-[13px] font-bold text-muted-foreground">{sub}</span>}
                  </button>
                </li>
              )
            })}
          </ul>
        </section>
      )}

      {empty && (
        <p className="rounded-3xl bg-card px-5 py-[22px] text-center text-[15px] font-bold text-muted-foreground">
          Nada para hoje. Toque em + para criar uma tarefa.
        </p>
      )}
    </>
  )
}

function DayCard({ model, today, nowMinute, streak, burstKey, pop, onPlanToday }: TodayViewProps) {
  const total = model.planned.length
  const left = total - model.plannedDone
  const calm = prefersReducedMotion()

  return (
    <section
      aria-label="Progresso do dia"
      className="relative flex flex-col gap-4 overflow-hidden rounded-[32px] bg-tank pt-[22px] pr-5 pb-6 pl-6"
    >
      {!calm && burstKey > 0 && (
        <span key={burstKey} aria-hidden className="pointer-events-none absolute inset-0">
          {[0, 240].map((delay) => (
            <span
              key={delay}
              className="absolute size-[150px] rounded-full border-[3px] border-met-fill opacity-0"
              style={{
                left: '50%',
                top: '55%',
                transform: 'translate(-50%, -50%) scale(.3)',
                animation: `goal-ring 1.3s cubic-bezier(.2,.8,.3,1) ${delay}ms forwards`,
              }}
            />
          ))}
        </span>
      )}

      {total > 0 ? (
        <>
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 flex-col gap-1">
              <p className="flex items-baseline gap-2">
                <span className="text-[80px] leading-[.95] font-extrabold tracking-[-3px] tabular-nums">{model.plannedDone}</span>
                <span className="text-[26px] font-extrabold tracking-[-0.5px]">de {total}</span>
              </p>
              <span className="text-[17px] font-bold text-ink-2">tarefas do dia feitas</span>
            </div>
            {streak !== null && (
              <span className="flex flex-none flex-col items-end gap-px rounded-[18px] bg-card px-[13px] pt-[9px] pb-2.5">
                <span className="text-xl leading-[1.1] font-black tracking-[-0.3px] tabular-nums">
                  {streak} {streak === 1 ? 'dia' : 'dias'}
                </span>
                <span className="text-xs font-extrabold text-muted-foreground">{model.allDone ? 'contando hoje' : 'seguidos'}</span>
              </span>
            )}
          </div>
          <div aria-hidden className="flex flex-wrap gap-2">
            {model.planned.map((task, index) => {
              const late = isLate(task, nowMinute) && isPlanned(task, today)
              const wave = burstKey > 0 && !calm
              return (
                <span
                  key={`${task.id}-${burstKey}`}
                  className={`flex size-[38px] items-center justify-center rounded-xl text-[17px] font-black text-primary-foreground transition-[background-color,box-shadow,transform] duration-300 ${task.done ? 'bg-primary shadow-[0_4px_10px_rgba(14,116,144,.25)]' : late ? 'bg-warning-soft shadow-[inset_0_0_0_2px_var(--warning-stripe)]' : 'bg-card shadow-[inset_0_0_0_2px_var(--wave-back)]'}`}
                  style={{
                    transform: pop === task.id ? 'scale(1.18)' : 'none',
                    animation: wave ? `tile-hop .65s cubic-bezier(.3,1.6,.5,1) ${index * 55}ms` : undefined,
                  }}
                >
                  {task.done ? '✓' : ''}
                </span>
              )
            })}
          </div>
          {left > 0 ? (
            <span className="text-[19px] font-extrabold">
              {left === 1 ? 'Falta 1 para o dia ficar verde' : `Faltam ${left} para o dia ficar verde`}
            </span>
          ) : (
            <span className="inline-flex h-10 items-center gap-2 self-start rounded-full bg-card px-4 text-[17px] font-black text-success shadow-[0_6px_18px_rgba(15,42,51,.10)]">
              ✓ Dia fechado!
            </span>
          )}
        </>
      ) : (
        <>
          <div className="flex flex-col gap-1.5">
            <span className="text-[44px] leading-none font-black tracking-[-1.2px]">Dia livre</span>
            <span className="text-base font-bold text-ink-2">Nenhuma tarefa marcada para hoje.</span>
          </div>
          <button
            type="button"
            onClick={onPlanToday}
            className="h-11 self-start rounded-full bg-primary px-[18px] text-base font-extrabold text-primary-foreground"
          >
            Planejar o dia
          </button>
        </>
      )}
    </section>
  )
}

function Timeline({ model, nowMinute, pop, onToggle, onOpen }: TodayViewProps) {
  type Row = { kind: 'now' } | { kind: 'task'; task: Task }
  const rows: Row[] = []
  let nowPlaced = false
  for (const task of model.timed) {
    if (!nowPlaced && task.time && timeToMinute(task.time) > nowMinute) {
      rows.push({ kind: 'now' })
      nowPlaced = true
    }
    rows.push({ kind: 'task', task })
  }
  if (!nowPlaced) rows.push({ kind: 'now' })

  return (
    <section className="flex flex-col gap-3 pt-1.5">
      <h2 className="px-1 text-[22px] font-black tracking-[-0.3px]">Seu dia</h2>
      <ul aria-label="Seu dia" className="relative flex flex-col overflow-hidden rounded-3xl bg-card py-1.5">
        <span aria-hidden className="absolute top-8 bottom-8 left-[90px] w-0.5 rounded-sm bg-line" />
        {rows.map((row) => {
          if (row.kind === 'now') {
            return (
              <li key="now" className="relative grid grid-cols-[52px_26px_minmax(0,1fr)] items-center gap-x-2.5 px-4 py-1">
                <span className="text-[13px] font-black text-primary tabular-nums">{minuteToTime(nowMinute)}</span>
                <span className="size-2.5 justify-self-center rounded-full bg-primary shadow-[0_0_0_4px_var(--primary-soft)]" />
                <span className="flex items-center gap-2">
                  <span className="h-0.5 flex-1 rounded-sm bg-primary" />
                  <span className="text-[13px] font-black text-primary">agora</span>
                </span>
              </li>
            )
          }
          const { task } = row
          const late = isLate(task, nowMinute)
          const next = model.next?.id === task.id
          const sub = [
            task.repeat ? `↻ ${formatRepeat(task.repeat)}` : null,
            late && task.time ? `passou ${relativeTime(task.time, nowMinute)}` : next && task.time ? relativeTime(task.time, nowMinute) : null,
          ]
            .filter(Boolean)
            .join(' · ')
          return (
            <li key={task.id} className={`relative flex items-stretch transition-colors duration-300 ${next ? 'bg-next' : ''}`}>
              <button
                type="button"
                role="checkbox"
                aria-checked={task.done}
                aria-label={`${task.done ? 'Desfazer' : 'Concluir'}: ${task.title}`}
                onClick={() => onToggle(task)}
                className="grid min-h-16 flex-none grid-cols-[52px_26px] items-center gap-x-2.5 pr-2.5 pl-4 text-left"
              >
                <span
                  className={`text-[15px] font-extrabold tabular-nums transition-colors duration-300 ${task.done ? 'text-muted-foreground' : late ? 'text-warning-strong' : next ? 'text-primary' : 'text-foreground'}`}
                >
                  {task.time}
                </span>
                <span className="justify-self-center">
                  <TaskNode done={task.done} tone={late ? 'late' : next ? 'next' : 'normal'} pop={pop === task.id} />
                </span>
              </button>
              <button
                type="button"
                onClick={() => onOpen(task)}
                className="flex min-h-16 min-w-0 flex-1 flex-col justify-center gap-px py-2 pr-3.5 text-left"
              >
                <TaskTitle title={task.title} done={task.done} />
                {sub && (
                  <span className={`text-[13px] font-bold ${late ? 'text-warning-strong' : next ? 'text-primary' : 'text-muted-foreground'}`}>
                    {sub}
                  </span>
                )}
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
