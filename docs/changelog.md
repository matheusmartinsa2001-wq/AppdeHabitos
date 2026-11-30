# Changelog — App de Hábitos

Registro resumido de cada entrega. Mais recente no topo.

---

## 2026-11-30 — Redesign do módulo Tarefas (design "Tarefas UX")

**Tipo**: Frontend (+ `recentDays` no histórico)

- Hoje: cartão do dia com quadradinhos, "Faltam N para o dia ficar verde", selo da sequência e comemoração ao fechar o dia; linha "Seu dia" com "agora", próxima destacada e atrasada no horário em laranja; "A qualquer hora"; faixa de atrasadas.
- Próximas agrupadas por dia com etiqueta de calendário; recorrentes com os dias desenhados.
- Atrasadas com "Venceu há N dias" e "Para hoje" em 1 toque.
- Botão "+" fixo ao lado da barra (`AppShell` ganhou `action`), nova tarefa já com o dia da aba (`?nova=` na URL).
- Painel novo: Uma vez / ↻ Repete, tira de 7 dias, "+ Adicionar horário", atalhos Dias úteis / Fim de semana e o resumo de onde a tarefa aparece.
- Histórico com a altura de cada dia, últimos 7 dias na sequência (`GET /tasks/history` devolve `recentDays`) e barra do percentual; Ajustes com a prévia do próximo aviso (`NotificationsCard` aceita `label` e `preview`).

---

## 2026-11-26 — Etapa 16: histórico de Tarefas

**Tipo**: Backend + frontend

- `GET /api/tasks/history?month=`: cada dia avaliado pelo que era dele (recorrentes pela regra da época e avulsas com a data), verde/vermelho/cinza, concluídas por dia, sequência (dias sem tarefa não quebram) e percentual do mês.
- Tela Histórico de Tarefas no visual do Histórico da Água, com ✓ de concluídas em cada dia e o detalhe do dia ao tocar.

---

## 2026-11-26 — Etapa 15: lembretes das tarefas

**Tipo**: Backend + frontend + migration

- A chamada de cada minuto do cron-job.org (`POST /api/jobs/water-reminders`, mesmo endereço) dispara também os lembretes das tarefas com horário: avulsa no dia dela, recorrente nos dias escolhidos, uma vez por dia, até 10 minutos de atraso, e não sai se já foi concluída.
- `JobsController` saiu do módulo Água para o módulo `jobs`. Tabela `task_reminder_dispatches` (migration `20261126233900_task_reminder_dispatches`) e cache em memória das tarefas com horário.
- Notificação "Tarefa: <título>" / "às HH:MM"; tocar abre `/tarefas`. Ajustes de Tarefas ganhou a chave de notificações.

---

## 2026-11-26 — Etapa 14: tarefas recorrentes

**Tipo**: Backend + frontend + migration

- Banco: `tasks.repeatDays` (dias da semana em bits) e `task_repeat_changes` (regra dos dias por dia de vigência, para o histórico), migration `20261126232139_task_recurrence`.
- API: `repeat` ao criar e editar (recorrente sem data; avulsa não vira recorrente nem o contrário), `repeat` em cada tarefa e a lista `recurring`. Concluir e desfazer valem para a ocorrência de hoje.
- Tela: "Repetir" no painel (Não repete / Todo dia / Alguns dias com os 7 dias), ocorrência do dia em Hoje com os dias ("qui · sex · 06:00") e seção "Recorrentes" no fim de Próximas.
- Hoje passa a ser ordenado só por horário (sem horário no fim), juntando avulsas e recorrentes.

---

## 2026-11-26 — Etapa 13: tarefas avulsas

**Tipo**: Backend + frontend + migration

- Banco: `tasks` e `task_completions` (migration `20261126223549_tasks`).
- API `/api/tasks`: listas Hoje/Próximas/Atrasadas, criar, editar, excluir (lógico), concluir e desfazer (só no mesmo dia). Data só hoje ou futura; horário só com data.
- Módulo Tarefas aberto na escolha de módulo, com barra Tarefas · Histórico · Ajustes: abas com contagem (Atrasadas em vermelho), "+ Nova tarefa", painel de criar/editar com Hoje/Amanhã/Outra data/Sem data, horário vencido destacado em Hoje e aviso com Desfazer. Histórico "Em breve"; Ajustes com "Sair".

---

## 2026-11-26 — Etapa 12: escolha de módulo

**Tipo**: Frontend + endereço da notificação

- Nova tela inicial (`/`) com só a escolha de módulo: **Água** e **Tarefas** ("Em breve" até a Etapa 13), e "Sair deste aparelho".
- O módulo Água continua igual, agora em `/agua` (Histórico e Ajustes já estavam em `/agua/...`). Botão "‹ Módulos" no topo das telas da Água.
- `AppShell` recebe as abas do módulo (`WATER_TABS` em `components/layout/moduleTabs.ts`), pronto para a barra própria de Tarefas.
- A notificação dos lembretes da Água abre direto `/agua`.

---

## 2026-11-26 — Módulo Tarefas: levantamento de requisitos

**Tipo**: Documentação

- `docs/regras-negocio.md` ganhou a seção "Módulo Tarefas" com as cinco funções aprovadas, as propostas de regra e seis perguntas em aberto. Roadmap com a Fase 3 (Tarefas). Nenhum código.

---

## 2026-11-25 — Etapa 3: proposta de modelagem do banco

**Tipo**: Documentação

- `docs/banco.md` com as tabelas, o diagrama e as regras de integridade: acesso (`users`, `refresh_tokens`, `push_subscriptions`) e Água (`water_goal_changes`, `water_reminders`, `water_intakes`, `water_reminder_dispatches`). Sem schema nem migration ainda.

---

## 2026-11-25 — Redesign do módulo Água (design do Claude Design)

**Tipo**: Frontend (sem mudança de regra ou API)

- **Visual oficial**: Nunito (embutida no build), azul-petróleo #0E7490, cartões brancos sobre fundo claro. Barra inferior Hoje · Histórico · Ajustes.
- **Hoje**:
  - tanque com água animada e total que "conta" até o valor novo;
  - "Tomei" do lembrete da vez em destaque, com "em 25 min" ou "há 1 h";
  - +200/+300/+500/Outro;
  - linha única "Seu dia" com a marca de "agora";
  - aviso com **Desfazer** logo depois de registrar, e comemoração ao bater a meta.
- **Histórico**:
  - cards grandes de sequência ("até ontem"/"contando hoje") e % do mês;
  - calendário com o nível de cada dia;
  - detalhe com "Faltaram X mL".
- **Ajustes**:
  - meta com −/+ 250 mL e "Salvar meta" só quando muda;
  - barra da soma dos lembretes;
  - painel inferior para criar, editar e excluir lembrete;
  - chave de notificações com "Enviar teste";
  - "Sair deste aparelho".
- As duas sugestões do design fora das regras (recorde e lembrete sugerido) ficaram de fora.
- **Testes**: frontend com 58 (novos para "Seu dia", lembrete da vez e meta −/+). O backend não mudou.
- **Verificado no navegador**, em tamanho de iPhone (402×874), as três telas:
  - registrar +300 com Desfazer;
  - histórico com o nível dos dias;
  - painel de edição de lembrete.

---

## 2026-11-25 — Etapa 10: histórico da água (calendário, sequência e percentual)

**Tipo**: Backend + frontend

- **API**: `GET /api/water/history?month=AAAA-MM`. Cada dia é avaliado pela meta que valia nele, hoje fica neutro, e a resposta traz a sequência atual e o percentual do mês.
- **Tela `/agua/historico`**, com atalho "📅 Histórico" na tela do dia:
  - cards de sequência e % do mês;
  - calendário colorido com legenda;
  - setas entre meses (o mês fica na URL);
  - toque no dia mostra "X de Y mL".
- **Testes**: backend com 60 unitários e 44 ponta a ponta; frontend com 48.
- **Verificado no navegador** (tamanho de celular, com dados de exemplo no banco local): cores, sequência (2 dias) e percentual (71%, 5 de 7) corretos.

---

## 2026-11-25 — Etapa 9: notificações dos lembretes

**Tipo**: Backend + frontend + infra

- **Backend**:
  - módulo `push` (inscrições por aparelho, status, teste, envio com `web-push` e chaves VAPID próprias);
  - `POST /api/jobs/water-reminders` para o cron-job.org, protegido por `X-Cron-Secret`.
- **Regras do envio**:
  - uma notificação por lembrete por dia, garantida no banco;
  - até 10 min de atraso;
  - lembrete já tomado não é notificado.
  - Os lembretes ficam em memória para o cron de cada minuto não acordar o banco à toa.
- **App**:
  - service worker próprio (`src/sw.ts`) que mostra a notificação e abre o app ao tocar;
  - card "Notificações dos lembretes" na configuração, com Ativar, Enviar teste e Desativar, e instruções quando o app não está instalado ou a permissão foi negada.
- **Testes**: backend com 53 unitários e 41 ponta a ponta; frontend com 42.
- **Verificado no Docker**:
  - o disparo recusa chamadas sem o segredo e responde com o segredo;
  - o card aparece na configuração.
  - O envio real precisa do iPhone, porque o navegador embutido bloqueia notificações.
- **Testado pelo usuário no iPhone**: depois de colocar as chaves no Render e criar o cron no cron-job.org, as notificações chegaram.

---

## 2026-11-25 — Etapa 8: Água do dia

**Tipo**: Backend + frontend

- **API**:
  - `GET /api/water/today`;
  - `POST /api/water/reminders/:id/confirm` ("tomei", uma vez por dia; 409 se repetir);
  - `POST /api/water/intakes` (registro livre de 50 a 2.000 mL);
  - `DELETE /api/water/intakes/:id` (só de hoje; 409 para dias anteriores).
- **Tela inicial (`/`) agora é a Água do dia**:
  - total × meta com barra de progresso e "Faltam X mL" / "Meta batida!";
  - lembretes de hoje com "Tomei" / "✓ Desfazer";
  - registro livre com +200/+300/+500 e outro valor;
  - lista dos registros de hoje com "Desfazer";
  - aviso quando os lembretes somam menos que a meta.
  - A tela provisória da conexão saiu.
- **Testes**: backend com 43 unitários e 33 ponta a ponta; frontend com 37.
- **Verificado no navegador** (tamanho de celular): "Tomei", +300, total e quanto falta atualizados, e os registros listados.

---

## 2026-11-25 — Etapa 7: Água, meta diária e lembretes

**Tipo**: Backend + frontend

- **API** (`/api/water`, módulo `water`):
  - `GET settings`;
  - `PUT goal` (vale a partir de hoje em Brasília; uma linha por dia de vigência);
  - `POST`/`PATCH`/`DELETE reminders` (horário `HH:MM`, 50–2.000 mL; sem horário repetido, com 409 e mensagem; exclusão lógica).
- **Tela `/agua/configuracao`**:
  - meta com sugestão de 4.000 mL antes da primeira;
  - lembretes em ordem de horário, com edição na própria linha e exclusão com confirmação;
  - soma × meta com o aviso amarelo de quanto falta;
  - atalho "Água → Configurar" na tela inicial.
- **Testes**: backend com 33 unitários e 25 ponta a ponta; frontend com 28.
- **Ajuste pedido pelo usuário no iPhone**: os campos de horário e mL do novo lembrete se sobrepunham no Safari. Agora ficam em grade de colunas fixas, com rótulo visível acima de cada um, e o campo de mL perdeu o "mL" repetido.
- **Verificado no navegador** (tamanho de celular): salvar a meta, adicionar lembretes, horário repetido recusado, excluir com confirmação, aviso da soma atualizado.

---

## 2026-11-25 — Etapa 6: app no ar e testado no iPhone

**Tipo**: Infra

- No ar, tudo no plano gratuito:
  - app: https://appde-habitos.vercel.app (Vercel);
  - backend: https://appdehabitos.onrender.com (Render, Docker);
  - banco: Postgres no Neon.
- Conferido daqui:
  - o health passa pela Vercel até o banco;
  - senha errada é recusada;
  - o Swagger fica fechado em produção;
  - o manifest e o service worker são servidos.
- **Testado pelo usuário no iPhone**, tudo como esperado:
  - login pelo Safari;
  - "Adicionar à Tela de Início" abre o app em tela cheia;
  - a sessão continua depois de fechar e reabrir o app, o que confirma o cookie com o repasse de `/api`;
  - "Sair" funciona.
- Mensagem de erro das variáveis de ambiente mais clara: mostra o nome da variável e a regra, nunca o valor.

---

## 2026-11-25 — Etapa 6: preparo do deploy

**Tipo**: Infra + backend

- `frontend/vercel.json`: a Vercel repassa `/api/*` ao backend no Render e serve o app como SPA. `sw.js` e `index.html` vão sem cache.
- `frontend/.env.production`: o build de produção chama a API em `/api`.
- Cookie de sessão `SameSite=Lax` (com `Secure` em produção), já que app e API ficam no mesmo site.
- Repositório git criado e enviado ao GitHub privado do usuário. `.gitattributes` com fim de linha LF.
- `docs/deploy.md` com o passo a passo para Neon, Render, Vercel e o teste no iPhone.

---

## 2026-11-25 — Etapa 5 aprovada

**Tipo**: Documentação

- O usuário aprovou a Etapa 5 e o prazo de sessão de 30 dias desde o último uso.

---

## 2026-11-25 — Etapa 5: login com senha

**Tipo**: Backend + frontend + banco

- **Conta única** (`auth/account-bootstrap.service.ts`): ao subir, o backend cria a conta com o hash bcrypt de `ADMIN_PASSWORD`. Se a variável mudar, atualiza o hash e encerra as sessões abertas. A senha nunca é gravada.
- **API**:
  - `POST /api/auth/login` (só `password`; 5 tentativas por minuto);
  - `POST /api/auth/refresh` (refresh token opaco e rotativo em cookie httpOnly; reuso de token já trocado encerra todas as sessões);
  - `POST /api/auth/logout`.
  - `JwtAuthGuard` global: toda rota nova exige login, exceto as `@Public()` (health e auth).
- **Banco**: migration `20261125130000_refresh_token_hash_unique` (`refresh_tokens.tokenHash` único).
- **App**:
  - tela de senha (`/login`) e sessão restaurada ao abrir o app;
  - access token só em memória, com renovação automática em 401;
  - "Sair" na tela inicial provisória;
  - servidor fora do ar mostra "Não foi possível conectar" + "Tentar novamente", em vez de mandar para o login.
- **Testes**: backend com 21 unitários e 17 ponta a ponta; frontend com 17.
- **Verificado no navegador**: senha errada, senha certa, sessão mantida ao recarregar e "Sair".

---

## 2026-11-25 — Etapa 4: estrutura inicial do código

**Tipo**: Backend + frontend + infra (sem funcionalidade de negócio)

- **Backend** (`backend/`): NestJS 11 com:
  - configuração validada (`config/`);
  - filtro global de erros e mensagens de validação em português (`common/`);
  - Prisma 7 com adapter pg (`database/`);
  - rate limit global;
  - utilitário de "hoje" em Brasília (`common/utils/brasilia.ts`);
  - módulo `health` (`GET /api/health`, que confere o banco).
- **Banco**: `prisma/schema.prisma` conforme `docs/banco.md`. A migration `20261125120000_init` tem os `CHECK` e os índices únicos parciais em SQL bruto.
- **Frontend** (`frontend/`): React 19 + Vite + Tailwind v4 + `vite-plugin-pwa`, com:
  - manifest em português, `display: standalone`;
  - ícones provisórios e metatags do iPhone (`apple-touch-icon`, `viewport-fit=cover`);
  - tela provisória que confere a conexão com a API, com "Tentar novamente" e aviso de servidor "acordando".
- **Docker Compose** de desenvolvimento nas portas 5433 (Postgres), 3001 (API) e 5174 (app), para não colidir com o Vivo Team Management.
- **Testes**:
  - backend: 6 unitários (health, Brasília, mensagens);
  - ponta a ponta: 7 (health, formato de erro, tabelas e as regras de "uma vez só" garantidas pelo banco);
  - frontend: 2.
- Verificado: build, lint e testes passam; containers no ar; tela aberta no navegador em tamanho de celular. O service worker não pôde ser confirmado no navegador embutido (ver backlog).

---

## 2026-11-25 — Etapa 3: modelagem do banco aprovada

**Tipo**: Documentação

- O usuário aprovou `docs/banco.md`.

---

## 2026-11-25 — Etapa 2: stack confirmada, tudo gratuito

**Tipo**: Documentação

- O usuário escolheu a opção 1: base do Vivo (NestJS + Prisma + Postgres no Neon, React + Vite PWA) e um cron externo gratuito para disparar os lembretes.
- Novo requisito do projeto, registrado em `CLAUDE.md` e `docs/decisoes.md`: nada pago, nem como sugestão.

---

## 2026-11-25 — Etapa 1 (requisitos) aprovada

**Tipo**: Documentação

- O usuário aprovou as regras de `docs/regras-negocio.md`. A Etapa 2 (confirmação da stack) começou.

---

## 2026-11-25 — Regras do módulo Água definidas

**Tipo**: Documentação

- `docs/regras-negocio.md`: regras da meta, dos lembretes, do registro, do "bateu a meta" e da visão macro, além da senha de acesso. A senha não fica escrita em lugar nenhum; ela virá de variável de ambiente.
- Roadmap e backlog atualizados. Os 3 últimos pontos (onde aparece o aviso de meta, os botões de registro livre e desfazer um registro de hoje) foram confirmados pelo usuário.

---

## 2026-11-25 — Requisitos: uso pessoal e módulo Água

**Tipo**: Documentação

- `docs/regras-negocio.md` com o pedido do módulo Água (lembretes com mL, alerta, "quanto falta", visão macro) e as perguntas em aberto.
- `docs/roadmap.md` com a Fase 2 (Água, Etapas 7–10, divisão proposta). Etapa 1 em andamento.
- Nenhum código.

---

## 2026-11-25 — Decisão: PWA com hospedagem gratuita

**Tipo**: Documentação

- Registrada em `docs/decisoes.md` a decisão de fazer o app como PWA para o iPhone, hospedado em planos gratuitos (Vercel/Netlify/Cloudflare Pages, Render/Koyeb, Neon/Supabase).
- `docs/arquitetura.md`, `docs/deploy.md`, `docs/roadmap.md` e `CLAUDE.md` ajustados. O roadmap ganhou a Etapa 6, um primeiro deploy com teste de instalação no iPhone.
- Nenhum código.

---

## 2026-11-25 — Estrutura inicial do projeto

**Tipo**: Documentação / estrutura

- Pastas `backend/`, `frontend/`, `scripts/` (vazias, com `README.md` explicando o que vai em cada uma) e `docs/`.
- `CLAUDE.md` com stack proposta (a confirmar), princípios de arquitetura, convenções, fluxo de trabalho por etapas com aprovação e checklist de conclusão — adaptados do projeto Vivo Team Management.
- `docs/`: `arquitetura`, `regras-negocio`, `padroes`, `decisoes`, `roadmap`, `backlog`, `changelog`, `api`, `banco`, `deploy`, `prompts`. Tudo que depende da conversa de requisitos está marcado `[A DEFINIR]`.
- Nenhum código de funcionalidade e nenhuma regra de negócio definidos.
