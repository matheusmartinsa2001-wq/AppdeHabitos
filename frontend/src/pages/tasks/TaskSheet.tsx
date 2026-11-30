import { useEffect, useRef, useState } from 'react'
import type { Task, TaskInput } from '@/types/tasks'
import { minuteToTime } from '@/utils/clock'
import { extractErrorMessage } from '@/utils/errors'
import { formatDayLong } from '@/utils/format'
import {
  addDays,
  formatTaskDate,
  monthShort,
  repeatSentence,
  TASK_TITLE_MAX,
  WEEKDAY_INITIALS,
  WEEKDAY_NAMES,
  WEEKDAY_SHORT_NAMES,
  weekdayOf,
} from './taskDates'

interface TaskSheetProps {
  open: boolean
  /** Muda a cada abertura: o formulário começa limpo com os valores da tarefa. */
  sessionKey: string
  /** Tarefa sendo editada; null = nova. */
  task: Task | null
  /** Hoje em Brasília, "AAAA-MM-DD". */
  today: string
  /** Dia que a nova tarefa já traz (Hoje, ou Amanhã na aba Próximas). */
  defaultDate: string
  nowMinute: number
  onClose: () => void
  /** Na edição, só os campos que mudaram. */
  onSave: (input: Partial<TaskInput>) => Promise<void>
  onDelete: () => Promise<void>
}

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/
const EVERY_DAY = [0, 1, 2, 3, 4, 5, 6]
const WORKDAYS = [1, 2, 3, 4, 5]
const WEEKEND = [0, 6]
const sameDays = (a: number[], b: number[]) => a.length === b.length && a.every((d, i) => d === b[i])

/** Painel que sobe de baixo para criar ou editar uma tarefa (design "Tarefas UX"). */
export function TaskSheet({ open, sessionKey, ...formProps }: TaskSheetProps) {
  return (
    <>
      <div
        aria-hidden
        onClick={formProps.onClose}
        className="fixed inset-0 z-[45] bg-foreground/35 transition-opacity duration-300"
        style={{ opacity: open ? 1 : 0, pointerEvents: open ? 'auto' : 'none' }}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-hidden={!open}
        aria-label={formProps.task ? 'Editar tarefa' : 'Nova tarefa'}
        className="fixed inset-x-0 bottom-0 z-[46] mx-auto max-h-[calc(100svh-56px)] max-w-[402px] overflow-y-auto rounded-t-[34px] bg-card shadow-[0_-12px_40px_rgba(15,42,51,.14)] transition-[transform,visibility] duration-[450ms] ease-[cubic-bezier(.2,1,.3,1)] [scrollbar-width:none]"
        style={{ transform: open ? 'translateY(0%)' : 'translateY(105%)', visibility: open ? 'visible' : 'hidden' }}
      >
        <div className="flex flex-col gap-4 px-6 pt-2.5" style={{ paddingBottom: 'calc(44px + env(safe-area-inset-bottom))' }}>
          <span aria-hidden className="h-[5px] w-[38px] self-center rounded-[3px] bg-today-fill" />
          <SheetForm key={sessionKey} open={open} {...formProps} />
        </div>
      </div>
    </>
  )
}

type SheetFormProps = Omit<TaskSheetProps, 'sessionKey'>

function SheetForm({ open, task, today, defaultDate, nowMinute, onClose, onSave, onDelete }: SheetFormProps) {
  const lastStripDay = addDays(today, 6)
  const [title, setTitle] = useState(task?.title ?? '')
  const [kind, setKind] = useState<'once' | 'repeat'>(task?.repeat ? 'repeat' : 'once')
  const [date, setDate] = useState<string | null>(task ? task.date : defaultDate)
  // Data além da tira de 7 dias: abre "Outra data" com o calendário.
  const [otherOpen, setOtherOpen] = useState(!!task?.date && task.date > lastStripDay)
  const [otherDate, setOtherDate] = useState(task?.date && task.date > lastStripDay ? task.date : '')
  const [time, setTime] = useState(task?.time ?? '')
  const [weekdays, setWeekdays] = useState<number[]>(task?.repeat ?? EVERY_DAY)
  const [error, setError] = useState<string | null>(null)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [busy, setBusy] = useState(false)
  const titleRef = useRef<HTMLInputElement>(null)

  // Nova tarefa: o teclado já abre no título, depois que o painel termina de subir.
  useEffect(() => {
    if (task || !open) return
    const timer = setTimeout(() => titleRef.current?.focus({ preventScroll: true }), 420)
    return () => clearTimeout(timer)
  }, [task, open])

  // Atrasada em edição: a data antiga aparece ("era") e fica até ser trocada.
  const pastDate = task?.date && task.date < today ? task.date : null
  const effDate = kind === 'repeat' ? null : otherOpen ? otherDate || null : date
  const sortedDays = [...weekdays].sort((a, b) => a - b)
  const showTime = kind === 'repeat' || otherOpen || date !== null
  // Sem a API de notificações (ex.: iPhone sem o app instalado), conta como desligado.
  const notificationsOn = typeof Notification !== 'undefined' && Notification.permission === 'granted'

  const change = (fn: () => void) => {
    fn()
    setError(null)
  }

  const save = async () => {
    const trimmed = title.trim()
    const problem = !trimmed
      ? 'Digite o título da tarefa'
      : kind === 'repeat' && sortedDays.length === 0
        ? 'Escolha pelo menos um dia da semana'
        : kind === 'once' && otherOpen && !otherDate
          ? 'Escolha a data'
          : effDate && effDate < today && effDate !== pastDate
            ? 'A data não pode ser antes de hoje'
            : time && !TIME.test(time)
              ? 'Horário inválido'
              : null
    if (problem) {
      setError(problem)
      return
    }
    const input: TaskInput = {
      title: trimmed,
      date: effDate,
      time: (effDate || kind === 'repeat') && time ? time : null,
      repeat: kind === 'repeat' ? sortedDays : null,
    }
    // Na edição, manda só o que mudou (uma atrasada pode mudar o título sem remarcar).
    const changes: Partial<TaskInput> = task
      ? Object.fromEntries(
          (Object.keys(input) as (keyof TaskInput)[])
            .filter((key) => JSON.stringify(input[key]) !== JSON.stringify(task[key]))
            .map((key) => [key, input[key]]),
        )
      : input
    setBusy(true)
    try {
      await onSave(changes)
    } catch (err) {
      setError(extractErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  const remove = async () => {
    setBusy(true)
    try {
      await onDelete()
    } catch (err) {
      setError(extractErrorMessage(err))
      setConfirmDelete(false)
    } finally {
      setBusy(false)
    }
  }

  const addTime = () =>
    change(() =>
      setTime(
        kind === 'repeat'
          ? '08:00'
          : !effDate || effDate === today
            ? minuteToTime(Math.min(23 * 60, (Math.floor(nowMinute / 60) + 1) * 60))
            : '09:00',
      ),
    )

  const summary = (() => {
    if (kind === 'repeat') {
      const what = sortedDays.length === 0 ? 'Escolha os dias' : repeatSentence(sortedDays)
      return {
        title: what + (time ? ` · ${time}` : ''),
        sub: task
          ? 'A mudança vale de hoje em diante. Os dias passados não mudam.'
          : 'Começa hoje. O dia não feito fica no histórico e não acumula.',
      }
    }
    if (otherOpen && !otherDate) return { title: 'Escolha a data', sub: 'Use o campo acima para abrir o calendário.' }
    if (!effDate) return { title: 'Sem data', sub: 'Fica em Hoje até você concluir. Não entra na conta do dia.' }
    if (effDate < today)
      return { title: `Atrasada desde ${formatTaskDate(effDate, today)}`, sub: 'Escolha um dia para remarcar, ou salve só o título.' }
    const when =
      effDate === today ? 'Hoje' : effDate === addDays(today, 1) ? 'Amanhã' : formatDayLong(effDate).replace(/^./, (c) => c.toUpperCase())
    const notice = time ? (notificationsOn ? ' Avisa no horário.' : ' Avisos desligados em Ajustes.') : ''
    return {
      title: when + (time ? ` às ${time}` : ''),
      sub: (effDate === today ? 'Aparece em Hoje e conta para o dia ficar verde.' : 'Fica em Próximas e, no dia, vai para Hoje.') + notice,
    }
  })()

  type Pill = { key: string; date: string | null; label?: string; top?: string; mid?: string; bottom?: string; warn?: boolean; other?: boolean }
  const pills: Pill[] = []
  if (pastDate)
    pills.push({ key: 'past', date: pastDate, top: WEEKDAY_SHORT_NAMES[weekdayOf(pastDate)], mid: String(Number(pastDate.slice(8))), bottom: 'era', warn: true })
  pills.push({ key: 'none', date: null, label: 'Sem\ndata' })
  for (let i = 0; i < 7; i++) {
    const d = addDays(today, i)
    pills.push({
      key: d,
      date: d,
      top: WEEKDAY_SHORT_NAMES[weekdayOf(d)],
      mid: String(Number(d.slice(8))),
      bottom: i === 0 ? 'hoje' : i === 1 ? 'amanhã' : d.endsWith('-01') ? monthShort(d) : '',
    })
  }
  pills.push({ key: 'other', date: null, label: 'Outra\ndata', other: true })

  const field =
    'w-full min-w-0 rounded-2xl border-[1.5px] border-border bg-background text-foreground font-extrabold outline-none focus:shadow-[0_0_0_3px_var(--primary-ring)]'

  return (
    <>
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-[22px] font-black">{task ? 'Editar tarefa' : 'Nova tarefa'}</h3>
        <button type="button" onClick={onClose} className="h-11 px-1 text-base font-extrabold text-primary">
          Cancelar
        </button>
      </div>

      <div className="relative">
        <input
          ref={titleRef}
          value={title}
          onChange={(e) => change(() => setTitle(e.target.value.slice(0, TASK_TITLE_MAX)))}
          onKeyDown={(e) => {
            if (e.key === 'Enter') void save()
          }}
          maxLength={TASK_TITLE_MAX}
          placeholder="O que você precisa fazer?"
          aria-label="Título"
          className={`${field} h-14 px-4 text-[19px] ${error && !title.trim() ? 'border-destructive' : ''}`}
        />
        {title.length > 90 && (
          <span className="absolute top-1/2 right-3.5 -translate-y-1/2 text-[13px] font-bold text-muted-foreground">
            {title.length}/{TASK_TITLE_MAX}
          </span>
        )}
      </div>

      {!task && (
        <div role="group" aria-label="Tipo" className="relative grid grid-cols-2 rounded-full bg-muted p-1">
          <span
            aria-hidden
            className="absolute top-1 bottom-1 left-1 w-[calc(50%-4px)] rounded-full bg-card shadow-[0_1px_4px_rgba(15,42,51,.12)] transition-transform duration-[350ms] ease-[cubic-bezier(.3,1.25,.45,1)]"
            style={{ transform: kind === 'repeat' ? 'translateX(100%)' : 'translateX(0)' }}
          />
          {(['once', 'repeat'] as const).map((k) => (
            <button
              key={k}
              type="button"
              aria-pressed={kind === k}
              onClick={() => change(() => setKind(k))}
              className={`relative h-10 text-[15px] font-extrabold transition-colors duration-300 ${kind === k ? 'text-primary-strong' : 'text-muted-foreground'}`}
            >
              {k === 'once' ? 'Uma vez' : '↻ Repete'}
            </button>
          ))}
        </div>
      )}

      {kind === 'once' && (
        <div className="flex flex-col gap-2">
          <span className="text-[13px] font-extrabold text-ink-2">Dia</span>
          <div
            role="group"
            aria-label="Dia"
            className="-mx-6 flex snap-x snap-proximity scroll-px-6 gap-2 overflow-x-auto px-6 pt-0.5 pb-1.5 [scrollbar-width:none]"
          >
            {pills.map((pill) => {
              const selected = pill.other ? otherOpen : !otherOpen && date === pill.date
              const name = pill.other
                ? 'Outra data'
                : pill.date === null
                  ? 'Sem data'
                  : pill.warn
                    ? `Manter ${formatTaskDate(pill.date, today)}`
                    : formatTaskDate(pill.date, today)
              return (
                <button
                  key={pill.key}
                  type="button"
                  aria-pressed={selected}
                  aria-label={name}
                  onClick={() =>
                    change(() => {
                      if (pill.other) {
                        setOtherOpen(true)
                        return
                      }
                      setOtherOpen(false)
                      setDate(pill.date)
                      if (!pill.date) setTime('')
                    })
                  }
                  className={`flex h-[72px] w-[60px] flex-none snap-start flex-col items-center justify-center gap-px rounded-[18px] transition-[background-color,color,box-shadow,transform] duration-200 active:scale-95 ${selected ? (pill.warn ? 'bg-warning-soft text-warning shadow-[inset_0_0_0_2px_var(--warning-stripe)]' : 'bg-primary text-primary-foreground shadow-[0_6px_14px_rgba(14,116,144,.28)]') : pill.warn ? 'bg-muted text-warning-strong' : 'bg-muted text-ink-2'}`}
                >
                  {pill.label ? (
                    <span className="text-center text-sm leading-[1.2] font-extrabold whitespace-pre-line">{pill.label}</span>
                  ) : (
                    <>
                      <span className="text-xs font-extrabold opacity-85">{pill.top}</span>
                      <span className="text-[22px] leading-[1.05] font-black tracking-[-0.4px]">{pill.mid}</span>
                      <span className="h-[13px] text-[11px] leading-[13px] font-extrabold opacity-85">{pill.bottom}</span>
                    </>
                  )}
                </button>
              )
            })}
          </div>
          {otherOpen && (
            <input
              type="date"
              value={otherDate}
              min={today}
              onChange={(e) => change(() => setOtherDate(e.target.value))}
              aria-label="Outra data"
              className={`${field} block h-[52px] appearance-none px-3.5 text-[17px] [&::-webkit-date-and-time-value]:text-left`}
            />
          )}
        </div>
      )}

      {kind === 'repeat' && (
        <div className="flex flex-col gap-2.5">
          <span className="text-[13px] font-extrabold text-ink-2">Dias</span>
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ['Todo dia', EVERY_DAY],
                ['Dias úteis', WORKDAYS],
                ['Fim de semana', WEEKEND],
              ] as const
            ).map(([label, list]) => {
              const on = sameDays(sortedDays, [...list])
              return (
                <button
                  key={label}
                  type="button"
                  aria-pressed={on}
                  onClick={() => change(() => setWeekdays([...list]))}
                  className={`h-9 rounded-full px-3.5 text-sm font-extrabold ${on ? 'bg-primary-soft text-primary-strong shadow-[inset_0_0_0_1.5px_var(--primary)]' : 'bg-muted text-ink-2'}`}
                >
                  {label}
                </button>
              )
            })}
          </div>
          <div role="group" aria-label="Dias da semana" className="grid grid-cols-7 gap-1.5">
            {EVERY_DAY.map((weekday) => {
              const on = weekdays.includes(weekday)
              return (
                <button
                  key={weekday}
                  type="button"
                  aria-pressed={on}
                  aria-label={WEEKDAY_NAMES[weekday]}
                  onClick={() => change(() => setWeekdays(on ? weekdays.filter((d) => d !== weekday) : [...weekdays, weekday]))}
                  className={`aspect-square rounded-full text-[15px] font-black transition-colors duration-200 ${on ? 'bg-primary text-primary-foreground' : 'bg-muted text-ink-2'}`}
                >
                  {WEEKDAY_INITIALS[weekday]}
                </button>
              )
            })}
          </div>
        </div>
      )}

      {showTime && (
        <div className="flex flex-col gap-2">
          <span className="text-[13px] font-extrabold text-ink-2">Horário</span>
          {!time ? (
            <button
              type="button"
              onClick={addTime}
              className="h-[52px] rounded-2xl border-[1.5px] border-dashed border-[var(--dashed)] text-base font-extrabold text-primary"
            >
              + Adicionar horário
            </button>
          ) : (
            <div className="grid grid-cols-[7.5rem_minmax(0,1fr)_auto] items-center gap-3">
              <input
                type="time"
                value={time}
                onChange={(e) => change(() => setTime(e.target.value))}
                aria-label="Horário"
                className={`${field} block h-[52px] appearance-none px-3 text-lg [&::-webkit-date-and-time-value]:text-left`}
              />
              <span className={`text-sm leading-[1.3] font-bold ${notificationsOn ? 'text-ink-2' : 'text-muted-foreground'}`}>
                {notificationsOn ? 'Avisa no horário' : 'Avisos desligados em Ajustes'}
              </span>
              <button type="button" onClick={() => change(() => setTime(''))} className="h-11 px-1 text-sm font-extrabold text-primary">
                Tirar
              </button>
            </div>
          )}
        </div>
      )}

      <div className="flex items-start gap-3 rounded-2xl bg-next px-3.5 py-3 shadow-[inset_0_0_0_1px_var(--primary-soft)]">
        <span aria-hidden className="mt-[7px] size-2 flex-none rounded-full bg-primary" />
        <span className="flex flex-col gap-0.5">
          <span className="text-[15px] font-black">{summary.title}</span>
          <span className="text-[13px] leading-[1.35] font-bold text-muted-foreground">{summary.sub}</span>
        </span>
      </div>

      {error && (
        <span role="alert" className="text-sm font-extrabold text-destructive">
          {error}
        </span>
      )}
      {!confirmDelete ? (
        <>
          <button
            type="button"
            disabled={busy}
            onClick={() => void save()}
            className="h-14 rounded-[18px] bg-primary text-[17px] font-black text-primary-foreground transition-transform duration-150 active:scale-[.98] disabled:opacity-70"
          >
            {busy ? 'Salvando…' : task ? 'Salvar tarefa' : 'Criar tarefa'}
          </button>
          {task && (
            <button type="button" onClick={() => setConfirmDelete(true)} className="h-12 text-base font-extrabold text-destructive">
              Excluir tarefa
            </button>
          )}
        </>
      ) : (
        <div className="flex flex-col gap-2.5 rounded-[18px] bg-destructive-soft p-4">
          <span className="text-base font-black text-destructive-ink">Excluir “{task?.title}”?</span>
          <span className="text-sm leading-snug font-bold text-destructive-ink">
            {task?.repeat
              ? 'Ela para de aparecer a partir de hoje. Os dias anteriores continuam no histórico.'
              : 'Se ela já foi concluída, a conclusão continua no histórico.'}
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => void remove()}
              className="h-[50px] flex-1 rounded-[14px] bg-destructive text-base font-black text-primary-foreground"
            >
              Excluir
            </button>
            <button type="button" onClick={() => setConfirmDelete(false)} className="h-[50px] flex-1 rounded-[14px] bg-card text-base font-extrabold">
              Manter
            </button>
          </div>
        </div>
      )}
    </>
  )
}
