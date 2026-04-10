# SimpleClick - TODO List

## Banco de Dados e Backend
- [x] Criar schema de banco de dados (projetos, tarefas, subtarefas, relacionamentos)
- [x] Implementar migrations SQL
- [x] Criar query helpers em server/db.ts
- [x] Implementar tRPC routers para projetos
- [x] Implementar tRPC routers para tarefas
- [x] Implementar tRPC routers para subtarefas
- [x] Implementar tRPC routers para usuários/responsáveis
- [x] Escrever testes vitest para backend

## Frontend - Autenticação e Layout
- [x] Configurar tema (cores, tipografia, espaçamento)
- [x] Criar DashboardLayout com sidebar
- [x] Implementar navegação principal
- [x] Criar página de autenticação
- [x] Implementar logout

## Frontend - Módulo de Projetos
- [x] Criar página de lista de projetos
- [x] Implementar criar projeto
- [x] Implementar editar projeto
- [x] Implementar arquivar projeto
- [x] Implementar excluir projeto
- [x] Implementar visualização de projeto (com tarefas)

## Frontend - Módulo de Tarefas
- [x] Criar página de lista de tarefas
- [x] Criar página de quadro kanban
- [x] Implementar criar tarefa
- [x] Implementar editar tarefa
- [x] Implementar mover tarefa entre status
- [x] Implementar excluir tarefa
- [x] Implementar filtros e busca

## Frontend - Módulo de Subtarefas
- [x] Implementar visualização de subtarefas
- [x] Implementar criar subtarefa
- [x] Implementar editar subtarefa
- [x] Implementar marcar subtarefa como concluída
- [x] Implementar barra de progresso baseada em subtarefas
- [x] Implementar excluir subtarefa
- [x] Integrar SubtasksPanel em página de detalhes de tarefa

## Frontend - Dashboard
- [x] Criar página de dashboard
- [x] Exibir projetos ativos
- [x] Exibir tarefas pendentes
- [x] Exibir tarefas atrasadas
- [x] Exibir tarefas concluídas recentemente
- [x] Implementar gráficos/cards de resumo

## UI/UX e Polimento
- [x] Garantir responsividade em mobile
- [x] Implementar loading states
- [x] Implementar error handling
- [x] Implementar empty states
- [x] Testes finais de usabilidade
- [x] Otimizar performance


## Bugs Encontrados
- [x] Página de Tarefas mostra "Nenhum projeto disponível" mesmo quando existem projetos criados (CORRIGIDO: erro de sintaxe em Tasks.tsx linha 275 + refatoração de db.ts com sintaxe correta do Drizzle ORM)


## Nova Funcionalidade - Kanban
- [x] Criar página de detalhes de projeto com visualização kanban
- [x] Implementar drag-and-drop para mover tarefas entre colunas
- [x] Testar kanban funcional


## Melhorias Solicitadas
- [x] Converter exibição de projetos em dropdown/menu lateral na página de Tarefas
- [x] Adicionar sistema de filtros com tags (status, prioridade, responsável)
- [x] Incluir todos os 4 status no Kanban (A fazer, Em andamento, Em revisão, Concluído)


## Funcionalidade - Responsáveis em Tarefas
- [x] Atualizar schema para adicionar campo assignedTo em tasks
- [x] Implementar migration SQL
- [x] Atualizar query helpers para suportar responsáveis
- [x] Adicionar seletor de responsável ao criar/editar tarefas
- [x] Implementar filtro por responsável na página de tarefas
- [x] Escrever testes para responsáveis

## Funcionalidade - Datas de Início e Vencimento
- [x] Adicionar campo startDate ao schema de tasks
- [x] Gerar e aplicar migration SQL
- [x] Adicionar campo de data de início no formulário
- [x] Exibir datas de início e vencimento nas tarefas
- [x] Destacar tarefas atrasadas com aviso visual
- [x] Corrigir erro de Select no formulário


## Funcionalidade - Edição de Tarefas
- [x] Criar modal de edição de tarefas
- [x] Implementar atualização de título
- [x] Implementar atualização de descrição
- [x] Implementar atualização de responsável
- [x] Implementar atualização de status e prioridade
- [x] Implementar atualização de datas
- [x] Integrar botão de edição nas tarefas
- [x] Testar edição de tarefas


## Funcionalidade - Comentários em Tarefas
- [x] Adicionar schema para comentários (comments table)
- [x] Implementar backend para criar/listar/deletar comentários
- [x] Implementar frontend para exibir comentários em tarefas
- [x] Implementar formulário para adicionar comentários
- [x] Testar funcionalidade de comentários

## Funcionalidade - Carga de Trabalho (Workload)
- [x] Adicionar campo workload (horas) ao schema de tasks
- [x] Adicionar schema para capacidade de usuários (user_capacity)
- [x] Implementar backend para cálculo de comprometimento
- [x] Implementar backend para cálculo de disponibilidade
- [x] Implementar interface de capacidade de usuários
- [x] Implementar dashboard de workload por usuário
- [x] Testar cálculos de workload


## Bug/Melhoria - Gestão de Membros de Projeto
- [x] Criar interface de gestão de membros de projeto
- [x] Implementar backend para adicionar/remover membros
- [x] Atualizar dropdown de responsável para listar membros do projeto
- [x] Permitir convidar usuários para projetos
- [x] Testar gestão de membros


## Melhoria - Dashboard de Acompanhamento de Carga de Trabalho
- [x] Melhorar página de Workload com visualização por usuário
- [x] Adicionar gráficos de carga de trabalho (barras, pizza, linha)
- [x] Implementar cards de resumo por usuário (comprometimento, disponibilidade, saldo)
- [x] Adicionar filtros por período e projeto
- [x] Implementar comparação entre usuários
- [x] Adicionar indicadores de sobrecarga visual
- [x] Testar dashboard de workload


## Bug - Drag-and-Drop no Kanban
- [x] Investigar problema de drag-and-drop no kanban
- [x] Implementar drag-and-drop funcional
- [x] Testar movimento de tarefas entre colunas
