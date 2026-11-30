import { useLocation, useNavigate, useSearchParams } from 'react-router-dom'

/**
 * "+" fixo ao lado da barra inferior de Tarefas (design "Tarefas UX"). Abre o painel de nova
 * tarefa pela URL (`?nova=`); em Histórico ou Ajustes, volta para Tarefas antes.
 */
export function NewTaskButton() {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [searchParams] = useSearchParams()

  const open = () => {
    const params = pathname === '/tarefas' ? new URLSearchParams(searchParams) : new URLSearchParams()
    params.set('nova', String(Date.now()))
    navigate({ pathname: '/tarefas', search: `?${params.toString()}` })
  }

  return (
    <button
      type="button"
      aria-label="Nova tarefa"
      onClick={open}
      className="relative size-[62px] flex-none rounded-full bg-primary shadow-[0_10px_24px_rgba(14,116,144,.35)] transition-transform duration-150 active:scale-[.94]"
    >
      <span aria-hidden className="absolute top-1/2 left-1/2 -mt-[1.5px] -ml-3 h-[3px] w-6 rounded-sm bg-primary-foreground" />
      <span aria-hidden className="absolute top-1/2 left-1/2 -mt-3 -ml-[1.5px] h-6 w-[3px] rounded-sm bg-primary-foreground" />
    </button>
  )
}
