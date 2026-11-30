import { useCallback, useEffect, useRef, useState } from 'react'
import { ScreenMessage } from '@/components/layout/ScreenMessage'
import { Button } from '@/components/ui/button'
import { useToast } from '@/components/ui/toast'
import { useUrlParam } from '@/hooks/useUrlParam'
import * as tasksService from '@/services/tasksService'
import type { Task, TaskInput, TaskLists, TasksHistory } from '@/types/tasks'
import { brasiliaMinuteOfDay } from '@/utils/clock'
import { extractErrorMessage } from '@/utils/errors'
import { formatDayLong } from '@/utils/format'
import { OverdueView, UpcomingView } from './ListViews'
import { addDays, formatTaskDate } from './taskDates'
import { TaskSheet } from './TaskSheet'
import { buildToday } from './tasksModel'
import { TodayView } from './TodayView'

type ListKey = 'hoje' | 'proximas' | 'atrasadas'

const TABS: { key: ListKey; label: string }[] = [
  { key: 'hoje', label: 'Hoje' },
  { key: 'proximas', label: 'Próximas' },
  { key: 'atrasadas', label: 'Atrasadas' },
]

/** Sequência até ontem (sem hoje), a partir do histórico: hoje conta à parte, na hora. */
function streakUntilYesterday(history: TasksHistory): number {
  const today = history.days.find((day) => day.status === 'today')
  const todayDone = !!today && today.planned.length > 0 && today.planned.every((item) => item.done)
  return history.currentStreak - (todayDone ? 1 : 0)
}

/**
 * Tela principal do módulo Tarefas (design "Tarefas UX"): abas Hoje, Próximas e Atrasadas.
 * O "+" fica na barra inferior e abre o painel com `?nova=` na URL.
 */
export function TasksPage() {
  const { showToast } = useToast()
  const [lists, setLists] = useState<TaskLists | null>(null)
  const [loadFailed, setLoadFailed] = useState(false)
  const [tab, setTab] = useUrlParam('lista', 'hoje')
  // "+" da barra: `?nova=<carimbo>` abre o painel de nova tarefa (o carimbo recomeça o formulário).
  const [nova, setNova] = useUrlParam('nova', '')
  const [busyId, setBusyId] = useState<string | null>(null)
  const [pop, setPop] = useState<string | null>(null)
  const [burstKey, setBurstKey] = useState(0)
  const [streakBase, setStreakBase] = useState<number | null>(null)
  const [nowMinute, setNowMinute] = useState(() => brasiliaMinuteOfDay())
  const [edit, setEdit] = useState<{ open: boolean; task: Task | null; key: number }>({ open: false, task: null, key: 0 })
  const popTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  const load = useCallback(
    () =>
      tasksService
        .getTaskLists()
        .then((data) => {
          setLists(data)
          setLoadFailed(false)
        })
        .catch((error: unknown) => {
          console.error(error)
          setLoadFailed(true)
        }),
    [],
  )

  // A sequência é um extra: se o histórico falhar, o cartão só não mostra o selo.
  const loadStreak = useCallback(
    () =>
      tasksService
        .getTasksHistory()
        .then((history) => setStreakBase(streakUntilYesterday(history)))
        .catch((error: unknown) => console.error(error)),
    [],
  )

  useEffect(() => {
    void load()
    void loadStreak()
    // Ao voltar para o app (ex.: no dia seguinte), recarrega as listas.
    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        setNowMinute(brasiliaMinuteOfDay())
        void load()
        void loadStreak()
      }
    }
    const timer = setInterval(() => setNowMinute(brasiliaMinuteOfDay()), 30_000)
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      clearInterval(timer)
      clearTimeout(popTimer.current)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [load, loadStreak])

  const current = TABS.find((t) => t.key === tab) ?? TABS[0]

  const openNew = () => setNova(String(Date.now()))
  const openEdit = (task: Task) => setEdit((e) => ({ open: true, task, key: e.key + 1 }))
  const closeSheet = () => {
    if (nova) setNova('')
    setEdit((e) => ({ ...e, open: false }))
  }

  const saveTask = async (input: Partial<TaskInput>) => {
    const editing = !nova && edit.task
    setLists(editing ? await tasksService.updateTask(editing.id, input) : await tasksService.createTask(input as TaskInput))
    closeSheet()
    if (editing || !lists) {
      showToast('Tarefa salva')
      return
    }
    const { date, repeat } = input as TaskInput
    showToast(
      repeat
        ? 'Recorrente criada'
        : !date
          ? 'Tarefa criada · sem data'
          : date === lists.day
            ? 'Tarefa criada para hoje'
            : date === addDays(lists.day, 1)
              ? 'Tarefa criada para amanhã'
              : `Tarefa criada para ${formatTaskDate(date, lists.day)}`,
    )
  }

  const deleteTask = async () => {
    if (!edit.task) return
    setLists(await tasksService.deleteTask(edit.task.id))
    closeSheet()
    showToast('Tarefa excluída')
  }

  const undo = (task: Task, message?: string) => {
    setBusyId(task.id)
    tasksService
      .undoCompleteTask(task.id)
      .then((data) => {
        setLists(data)
        if (message) showToast(message)
      })
      .catch((error: unknown) => showToast(extractErrorMessage(error)))
      .finally(() => setBusyId(null))
  }

  const toggle = (task: Task) => {
    if (!lists || busyId) return
    if (task.done) {
      undo(task, 'Conclusão desfeita')
      return
    }
    const before = buildToday(lists.today, lists.day, nowMinute)
    setBusyId(task.id)
    tasksService
      .completeTask(task.id)
      .then((data) => {
        setLists(data)
        clearTimeout(popTimer.current)
        setPop(task.id)
        popTimer.current = setTimeout(() => setPop(null), 260)
        const after = buildToday(data.today, data.day, nowMinute)
        if (after.allDone && !before.allDone) {
          setBurstKey((k) => k + 1)
          const days = (streakBase ?? 0) + 1
          showToast(`Dia fechado! ${days} ${days === 1 ? 'dia seguido' : 'dias seguidos'}`, { onUndo: () => undo(task) })
        } else {
          showToast('Tarefa concluída', { onUndo: () => undo(task) })
        }
      })
      .catch((error: unknown) => showToast(extractErrorMessage(error)))
      .finally(() => setBusyId(null))
  }

  /** "Para hoje": remarca a atrasada para hoje (sem Desfazer: voltar seria remarcar para o passado). */
  const toToday = (task: Task) => {
    if (!lists) return
    setBusyId(task.id)
    tasksService
      .updateTask(task.id, { date: lists.day })
      .then((data) => {
        setLists(data)
        showToast(`“${task.title}” foi para hoje`)
      })
      .catch((error: unknown) => showToast(extractErrorMessage(error)))
      .finally(() => setBusyId(null))
  }

  if (!lists) {
    return loadFailed ? (
      <ScreenMessage>
        <p className="text-destructive">Não foi possível carregar as tarefas.</p>
        <Button onClick={() => void load()}>Tentar novamente</Button>
      </ScreenMessage>
    ) : (
      <ScreenMessage>Carregando…</ScreenMessage>
    )
  }

  const model = buildToday(lists.today, lists.day, nowMinute)
  const counts: Record<ListKey, number> = {
    hoje: lists.today.filter((t) => !t.done).length,
    proximas: lists.upcoming.filter((t) => !t.done).length,
    atrasadas: lists.overdue.length,
  }
  const activeIndex = TABS.indexOf(current)
  const sheetOpen = !!nova || edit.open
  const sheetTask = nova ? null : edit.task
  // Nova tarefa já vem com o dia: Amanhã na aba Próximas; Hoje nas outras.
  const defaultDate = current.key === 'proximas' ? addDays(lists.day, 1) : lists.day

  return (
    <div className="flex flex-col gap-[18px] px-6">
      <header className="flex flex-col gap-0.5 px-1 pt-1">
        <span className="text-[15px] font-bold text-muted-foreground first-letter:uppercase">{formatDayLong(lists.day)}</span>
        <h1 className="text-[34px] leading-10 font-black tracking-[-0.6px]">Tarefas</h1>
      </header>

      <div role="tablist" aria-label="Listas" className="relative grid grid-cols-3 gap-1 rounded-full bg-card p-1.5">
        <span
          aria-hidden
          className="absolute top-1.5 bottom-1.5 left-1.5 w-[calc((100%-20px)/3)] rounded-full bg-primary-soft transition-transform duration-[450ms] ease-[cubic-bezier(.3,1.25,.45,1)]"
          style={{ transform: `translateX(calc(${activeIndex} * (100% + 4px)))` }}
        />
        {TABS.map((t) => {
          const active = t.key === current.key
          const count = counts[t.key]
          return (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                setTab(t.key)
                window.scrollTo(0, 0)
              }}
              className={`relative flex h-11 items-center justify-center gap-1.5 rounded-full text-[15px] font-extrabold transition-colors duration-300 ${active ? 'text-primary-strong' : 'text-muted-foreground'}`}
            >
              {t.label}
              {count > 0 && (
                <span
                  className={`min-w-5 rounded-full px-1.5 text-center text-xs leading-5 font-black ${t.key === 'atrasadas' ? 'bg-destructive text-primary-foreground' : 'bg-muted text-ink-2'}`}
                >
                  {count}
                </span>
              )}
            </button>
          )
        })}
      </div>

      {current.key === 'hoje' && (
        <TodayView
          model={model}
          today={lists.day}
          nowMinute={nowMinute}
          overdueCount={lists.overdue.length}
          streak={streakBase === null ? null : streakBase + (model.allDone ? 1 : 0)}
          burstKey={burstKey}
          pop={pop}
          onToggle={toggle}
          onOpen={openEdit}
          onPlanToday={openNew}
          onShowOverdue={() => {
            setTab('atrasadas')
            window.scrollTo(0, 0)
          }}
        />
      )}
      {current.key === 'proximas' && (
        <UpcomingView
          upcoming={lists.upcoming}
          recurring={lists.recurring}
          today={lists.day}
          pop={pop}
          onToggle={toggle}
          onOpen={openEdit}
        />
      )}
      {current.key === 'atrasadas' && (
        <OverdueView
          overdue={lists.overdue}
          today={lists.day}
          busyId={busyId}
          pop={pop}
          onToggle={toggle}
          onOpen={openEdit}
          onToToday={toToday}
        />
      )}

      <TaskSheet
        open={sheetOpen}
        sessionKey={nova ? `nova-${nova}` : `edit-${edit.key}`}
        task={sheetTask}
        today={lists.day}
        defaultDate={defaultDate}
        nowMinute={nowMinute}
        onClose={closeSheet}
        onSave={saveTask}
        onDelete={deleteTask}
      />
    </div>
  )
}
