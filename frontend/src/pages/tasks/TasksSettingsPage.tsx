import { useEffect, useState } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { NotificationsCard } from '@/pages/water/NotificationsCard'
import * as tasksService from '@/services/tasksService'
import type { Task } from '@/types/tasks'
import { brasiliaMinuteOfDay, relativeTime, timeToMinute } from '@/utils/clock'

/**
 * Ajustes de Tarefas (design "Tarefas UX"): notificações com a prévia do próximo aviso (a mesma
 * inscrição do aparelho vale para Água e Tarefas) e "Sair".
 */
export function TasksSettingsPage() {
  const { logout } = useAuth()
  const [next, setNext] = useState<Task | null | undefined>(undefined)
  const [nowMinute] = useState(() => brasiliaMinuteOfDay())

  useEffect(() => {
    tasksService
      .getTaskLists()
      .then((lists) =>
        lists.today
          .filter((t) => !t.done && t.time && timeToMinute(t.time) >= nowMinute)
          .sort((a, b) => timeToMinute(a.time as string) - timeToMinute(b.time as string))[0] ?? null,
      )
      .catch((error: unknown) => {
        console.error(error)
        return undefined
      })
      .then(setNext)
  }, [nowMinute])

  const preview =
    next === undefined ? null : (
      <>
        <span className="text-[13px] font-extrabold text-ink-2">Próximo aviso</span>
        {next ? (
          <div className="flex items-center gap-3 rounded-[18px] bg-muted p-3">
            <img src="/apple-touch-icon.png" alt="" className="size-10 flex-none rounded-[11px] object-cover" />
            <span className="flex min-w-0 flex-1 flex-col gap-px">
              <span className="flex justify-between gap-2 text-xs font-extrabold text-muted-foreground">
                <span>Hábitos</span>
                <span>{relativeTime(next.time as string, nowMinute)}</span>
              </span>
              <span className="text-[15px] font-extrabold">Tarefa: {next.title}</span>
              <span className="text-sm font-bold text-ink-2">às {next.time}</span>
            </span>
          </div>
        ) : (
          <span className="text-sm font-bold text-muted-foreground">Nenhuma tarefa com horário pendente hoje.</span>
        )}
      </>
    )

  return (
    <div className="flex flex-col gap-[26px] px-6">
      <header className="flex flex-col gap-0.5 px-1 pt-1">
        <span className="text-[15px] font-bold text-muted-foreground">Tarefas</span>
        <h1 className="text-[34px] leading-10 font-black tracking-[-0.6px]">Ajustes</h1>
      </header>
      <div className="flex flex-col gap-2.5">
        <NotificationsCard label="Avisar no horário das tarefas" preview={preview} />
        <p className="px-1 text-sm leading-[1.4] font-bold text-muted-foreground">
          Valem para Água e Tarefas neste aparelho. Atrasadas e tarefas sem data não avisam.
        </p>
      </div>
      <section className="flex flex-col rounded-3xl bg-card px-[18px] py-1">
        <button
          type="button"
          onClick={() => void logout().catch((error: unknown) => console.error(error))}
          className="h-14 p-0 text-left text-[17px] font-extrabold text-destructive"
        >
          Sair deste aparelho
        </button>
      </section>
    </div>
  )
}
