/** Bolinha de concluir das tarefas (design "Tarefas UX"): feita, atrasada, próxima ou normal. */
export function TaskNode({
  done,
  tone = 'normal',
  pop = false,
}: {
  done: boolean
  tone?: 'normal' | 'late' | 'next'
  pop?: boolean
}) {
  const color = done
    ? 'border-primary bg-primary'
    : tone === 'late'
      ? 'border-warning-stripe bg-warning-soft'
      : tone === 'next'
        ? 'border-primary bg-card'
        : 'border-subtle bg-card'
  return (
    <span
      className={`flex size-[26px] items-center justify-center rounded-full border-2 text-sm font-black text-primary-foreground transition-[background-color,border-color,transform] duration-[250ms,250ms,350ms] ease-[ease,ease,cubic-bezier(.3,1.6,.5,1)] ${color}`}
      style={{ transform: pop ? 'scale(1.22)' : 'scale(1)' }}
    >
      {done ? '✓' : ''}
    </span>
  )
}

/** Título da tarefa: riscado quando feita (a cor do risco anima). */
export function TaskTitle({ title, done }: { title: string; done: boolean }) {
  return (
    <span
      className={`text-[17px] leading-[1.35] font-extrabold [overflow-wrap:anywhere] line-through decoration-2 transition-colors duration-300 ${done ? 'text-subtle decoration-subtle' : 'text-foreground decoration-transparent'}`}
    >
      {title}
    </span>
  )
}
