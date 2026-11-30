import { screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import * as tasksService from '@/services/tasksService'
import { renderWithProviders } from '@/test/render'
import type { Task, TaskLists, TasksHistory } from '@/types/tasks'
import { TasksPage } from './TasksPage'

vi.mock('@/services/tasksService', () => ({
  getTaskLists: vi.fn(),
  getTasksHistory: vi.fn(),
  createTask: vi.fn(),
  updateTask: vi.fn(),
  deleteTask: vi.fn(),
  completeTask: vi.fn(),
  undoCompleteTask: vi.fn(),
}))
const service = vi.mocked(tasksService)

const TODAY = '2026-11-26'
const task = (overrides: Partial<Task>): Task => ({
  id: 'id',
  title: 'Tarefa',
  date: null,
  time: null,
  repeat: null,
  done: false,
  ...overrides,
})

function lists(overrides: Partial<TaskLists> = {}): TaskLists {
  return {
    day: TODAY,
    today: [
      task({ id: 'a', title: 'Reunião', date: TODAY, time: '10:00' }),
      task({ id: 'b', title: 'Comprar pão', date: TODAY, time: '18:00' }),
      task({ id: 'c', title: 'Ler um livro' }),
    ],
    upcoming: [
      task({ id: 'd', title: 'Dentista', date: '2026-11-27', time: '09:00' }),
      task({ id: 'f', title: 'Feira', date: '2026-11-28' }),
    ],
    overdue: [task({ id: 'e', title: 'Pagar a luz', date: '2026-11-20' })],
    recurring: [task({ id: 'r', title: 'Academia', time: '06:00', repeat: [1, 3, 5] })],
    ...overrides,
  }
}

const history = { days: [], recentDays: [], currentStreak: 3 } as unknown as TasksHistory

describe('TasksPage (design "Tarefas UX")', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.useFakeTimers({ toFake: ['Date'] })
    // Quinta, 26/11 14:00 em Brasília.
    vi.setSystemTime(new Date('2026-11-26T17:00:00Z'))
    vi.spyOn(console, 'error').mockImplementation(() => {})
    service.getTasksHistory.mockResolvedValue(history)
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('Hoje: cartão do dia, sequência, "Seu dia" com agora e "A qualquer hora"', async () => {
    service.getTaskLists.mockResolvedValue(lists())
    renderWithProviders(<TasksPage />, { route: '/tarefas' })

    const card = await screen.findByRole('region', { name: 'Progresso do dia' })
    expect(within(card).getByText('de 2')).toBeInTheDocument()
    expect(within(card).getByText('Faltam 2 para o dia ficar verde')).toBeInTheDocument()
    expect(await within(card).findByText('3 dias')).toBeInTheDocument()

    const timeline = screen.getByRole('list', { name: 'Seu dia' })
    expect(within(timeline).getByText('passou há 4 h')).toBeInTheDocument()
    expect(within(timeline).getByText('agora')).toBeInTheDocument()
    expect(within(timeline).getByText('em 4 h')).toBeInTheDocument()
    expect(within(screen.getByRole('list', { name: 'A qualquer hora' })).getByText('Sem data')).toBeInTheDocument()

    expect(screen.getByRole('tab', { name: /^Hoje/ })).toHaveTextContent('Hoje3')
    expect(screen.getByText('1 tarefa atrasada')).toBeInTheDocument()
  })

  it('a faixa de atrasadas leva para a aba Atrasadas; "Para hoje" remarca', async () => {
    service.getTaskLists.mockResolvedValue(lists())
    service.updateTask.mockResolvedValue(lists({ overdue: [] }))
    const { user } = renderWithProviders(<TasksPage />, { route: '/tarefas' })

    await user.click(await screen.findByRole('button', { name: 'Ver' }))
    expect(screen.getByText('Venceu há 6 dias · sex., 20 de nov.')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Para hoje' }))
    expect(service.updateTask).toHaveBeenCalledWith('e', { date: TODAY })
    expect(await screen.findByText('“Pagar a luz” foi para hoje')).toBeInTheDocument()
    expect(screen.getByText('Nenhuma tarefa atrasada.')).toBeInTheDocument()
  })

  it('Próximas agrupadas por dia e recorrentes com os dias desenhados', async () => {
    service.getTaskLists.mockResolvedValue(lists())
    renderWithProviders(<TasksPage />, { route: '/tarefas?lista=proximas' })

    expect(await screen.findByRole('list', { name: 'Amanhã' })).toHaveTextContent('Dentista09:00')
    expect(screen.getByRole('list', { name: 'sáb., 28 de nov.' })).toHaveTextContent('Feira')
    const recurring = screen.getByRole('list', { name: 'Recorrentes' })
    expect(within(recurring).getByLabelText('Dias: seg, qua, sex')).toBeInTheDocument()
    expect(within(recurring).queryByRole('checkbox')).not.toBeInTheDocument()
  })

  it('concluir a última do dia fecha o dia com a sequência no aviso', async () => {
    const one = lists({ today: [task({ id: 'a', title: 'Reunião', date: TODAY, time: '10:00' })] })
    service.getTaskLists.mockResolvedValue(one)
    service.completeTask.mockResolvedValue(lists({ today: [{ ...one.today[0], done: true }] }))
    service.undoCompleteTask.mockResolvedValue(one)
    const { user } = renderWithProviders(<TasksPage />, { route: '/tarefas' })

    await screen.findByText('3 dias')
    await user.click(screen.getByRole('checkbox', { name: 'Concluir: Reunião' }))
    expect(await screen.findByText('Dia fechado! 4 dias seguidos')).toBeInTheDocument()
    expect(screen.getByText('✓ Dia fechado!')).toBeInTheDocument()
    expect(screen.getByText('4 dias')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Desfazer' }))
    await waitFor(() => expect(service.undoCompleteTask).toHaveBeenCalledWith('a'))
  })

  it('"+" na aba Próximas abre a nova tarefa já em Amanhã', async () => {
    service.getTaskLists.mockResolvedValue(lists())
    service.createTask.mockResolvedValue(lists())
    const { user } = renderWithProviders(<TasksPage />, { route: '/tarefas?lista=proximas&nova=1' })

    const dialog = await screen.findByRole('dialog', { name: 'Nova tarefa' })
    expect(within(dialog).getByRole('button', { name: 'Amanhã' })).toHaveAttribute('aria-pressed', 'true')
    await user.type(within(dialog).getByLabelText('Título'), '  Mercado ')
    await user.click(within(dialog).getByRole('button', { name: '+ Adicionar horário' }))
    expect(within(dialog).getByLabelText('Horário')).toHaveValue('09:00')
    expect(within(dialog).getByText('Amanhã às 09:00')).toBeInTheDocument()
    await user.click(within(dialog).getByRole('button', { name: 'Criar tarefa' }))

    expect(service.createTask).toHaveBeenCalledWith({ title: 'Mercado', date: '2026-11-27', time: '09:00', repeat: null })
    expect(await screen.findByText('Tarefa criada para amanhã')).toBeInTheDocument()
  })

  it('nova recorrente com o atalho "Dias úteis"', async () => {
    service.getTaskLists.mockResolvedValue(lists())
    service.createTask.mockResolvedValue(lists())
    const { user } = renderWithProviders(<TasksPage />, { route: '/tarefas?nova=1' })

    const dialog = await screen.findByRole('dialog', { name: 'Nova tarefa' })
    expect(within(dialog).getByRole('button', { name: 'Hoje' })).toHaveAttribute('aria-pressed', 'true')
    await user.type(within(dialog).getByLabelText('Título'), 'Inglês')
    await user.click(within(dialog).getByRole('button', { name: '↻ Repete' }))
    await user.click(within(dialog).getByRole('button', { name: 'Dias úteis' }))
    expect(within(dialog).getByText('Seg, ter, qua, qui e sex')).toBeInTheDocument()
    await user.click(within(dialog).getByRole('button', { name: 'Criar tarefa' }))
    expect(service.createTask).toHaveBeenCalledWith({ title: 'Inglês', date: null, time: null, repeat: [1, 2, 3, 4, 5] })
    expect(await screen.findByText('Recorrente criada')).toBeInTheDocument()
  })

  it('título vazio não é enviado', async () => {
    service.getTaskLists.mockResolvedValue(lists())
    const { user } = renderWithProviders(<TasksPage />, { route: '/tarefas?nova=1' })

    const dialog = await screen.findByRole('dialog', { name: 'Nova tarefa' })
    await user.click(within(dialog).getByRole('button', { name: 'Criar tarefa' }))
    expect(within(dialog).getByRole('alert')).toHaveTextContent('Digite o título da tarefa')
    expect(service.createTask).not.toHaveBeenCalled()
  })

  it('editar uma atrasada: mostra a data antiga e salva só o título', async () => {
    service.getTaskLists.mockResolvedValue(lists())
    service.updateTask.mockResolvedValue(lists())
    const { user } = renderWithProviders(<TasksPage />, { route: '/tarefas?lista=atrasadas' })

    await user.click(await screen.findByText('Pagar a luz'))
    const dialog = screen.getByRole('dialog', { name: 'Editar tarefa' })
    expect(within(dialog).getByRole('button', { name: 'Manter sex., 20 de nov.' })).toHaveAttribute('aria-pressed', 'true')
    expect(within(dialog).queryByRole('button', { name: 'Uma vez' })).not.toBeInTheDocument()
    const title = within(dialog).getByDisplayValue('Pagar a luz')
    await user.clear(title)
    await user.type(title, 'Pagar a conta de luz')
    await user.click(within(dialog).getByRole('button', { name: 'Salvar tarefa' }))

    expect(service.updateTask).toHaveBeenCalledWith('e', { title: 'Pagar a conta de luz' })
  })

  it('editar recorrente: muda os dias (sem trocar o tipo)', async () => {
    service.getTaskLists.mockResolvedValue(lists())
    service.updateTask.mockResolvedValue(lists())
    const { user } = renderWithProviders(<TasksPage />, { route: '/tarefas?lista=proximas' })

    await user.click(await screen.findByText('Academia'))
    const dialog = screen.getByRole('dialog', { name: 'Editar tarefa' })
    await user.click(within(dialog).getByRole('button', { name: 'sábado' }))
    await user.click(within(dialog).getByRole('button', { name: 'Salvar tarefa' }))
    expect(service.updateTask).toHaveBeenCalledWith('r', { repeat: [1, 3, 5, 6] })
  })

  it('excluir pede confirmação', async () => {
    service.getTaskLists.mockResolvedValue(lists())
    service.deleteTask.mockResolvedValue(lists())
    const { user } = renderWithProviders(<TasksPage />, { route: '/tarefas' })

    await user.click(await screen.findByText('Ler um livro'))
    const dialog = screen.getByRole('dialog', { name: 'Editar tarefa' })
    await user.click(within(dialog).getByRole('button', { name: 'Excluir tarefa' }))
    expect(service.deleteTask).not.toHaveBeenCalled()
    await user.click(within(dialog).getByRole('button', { name: 'Excluir' }))
    expect(service.deleteTask).toHaveBeenCalledWith('c')
  })

  it('dia sem tarefa marcada: "Dia livre"; falha ao carregar é diferente', async () => {
    service.getTaskLists.mockRejectedValueOnce(new Error('rede'))
    const { user } = renderWithProviders(<TasksPage />, { route: '/tarefas' })
    expect(await screen.findByText('Não foi possível carregar as tarefas.')).toBeInTheDocument()

    service.getTaskLists.mockResolvedValue(lists({ today: [], overdue: [] }))
    await user.click(screen.getByRole('button', { name: 'Tentar novamente' }))
    expect(await screen.findByText('Dia livre')).toBeInTheDocument()
    expect(screen.getByText(/Nada para hoje/)).toBeInTheDocument()
  })
})
