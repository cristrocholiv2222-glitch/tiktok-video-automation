# TikTok Shop Video Automation — TODO

## Backend / Database
- [x] Schema: tabela models (imagem da modelo + metadados)
- [x] Schema: tabela products (imagem do produto + metadados)
- [x] Schema: tabela generation_sessions (modelo + produto + script + prompts)
- [x] Migrar schema e aplicar no banco
- [x] Helper db: CRUD de modelos
- [x] Helper db: CRUD de produtos
- [x] Helper db: CRUD de sessoes de geracao
- [x] Helper db: estatisticas do dashboard
- [x] Router: upload de imagem da modelo (S3)
- [x] Router: upload de imagem do produto (S3)
- [x] Router: CRUD de modelos
- [x] Router: CRUD de produtos
- [x] Router: gerar script PT-BR estilo "amiga dando dica"
- [x] Router: gerar prompts Nano Banana Pro (3 variacoes)
- [x] Router: gerar prompts Veo 3.1 (cenas cinematograficas + audio PT-BR)
- [x] Router: CRUD de sessoes + instrucoes Google Flow
- [x] Router: estatisticas de dashboard

## Frontend
- [x] Design system: tema escuro premium (preto/roxo/gradiente neon)
- [x] Layout: AppLayout com sidebar responsiva
- [x] Pagina: Landing Page
- [x] Pagina: Dashboard (metricas)
- [x] Pagina: Modelos (upload drag-and-drop + galeria)
- [x] Pagina: Produtos (upload drag-and-drop + galeria)
- [x] Pagina: Gerar Video (5 etapas: Modo -> Selecao -> Script -> Nano Banana -> Veo 3)
- [x] Pagina: Historico de Sessoes
- [x] Pagina: Detalhe da Sessao
- [x] Botoes de copia para todos os prompts
- [x] Instrucoes de uso no Google Flow com Auto Flow
- [x] Animacoes de loading durante geracao de IA

## Analise de Referencia
- [x] Analise de 7 videos da Amanda Shop TikTok
- [x] Transcricao de narracao PT-BR dos videos
- [x] Dois estilos mapeados: Modo Influencer e Modo Produto

## Testes
- [x] Teste: router de auth (me, logout)
- [x] Teste: router de modelos (criar, listar, upload)
- [x] Teste: router de produtos (criar, listar)
- [x] Teste: router de sessoes (criar, listar, buscar, gerar script influencer, gerar script produto)
- [x] Teste: router de dashboard (estatisticas)
- [x] Total: 13 testes passando

## Melhorias Futuras
- [ ] Templates por nicho (beleza, saude, casa, tech, esporte)
- [ ] Exportacao em lote de prompts (.txt / .csv)
- [ ] Biblioteca de estilos visuais favoritos
- [ ] Analise de conversao e sugestoes de melhoria de script

## Melhorias em andamento
- [x] Etapa 3 (Script): botão "Gerar Outro Script" com seletor de público-alvo (feminino, masculino, neutro)
- [x] Backend: campo targetAudience no generateScript

## Melhorias UX - Rodada 3
- [x] Nano Banana: incorporar negative prompt inline no prompt principal (sem campo separado)
- [x] Botão "Copiar Tudo" por etapa (copia todos os prompts de uma vez)
- [x] Indicador de duração total estimada do vídeo (soma das cenas Veo 3)
- [ ] Exportar sessão como TXT formatado

## Modo Batch
- [ ] Backend: procedimento batchGenerate que processa múltiplos produtos em sequência
- [ ] Página /batch com seleção múltipla de produtos e modelos
- [ ] Fila de progresso em tempo real (produto por produto)
- [ ] Exportação TXT formatado para Auto Flow
- [ ] Exportação CSV com todos os prompts organizados
- [ ] Navegação: adicionar item Batch no sidebar

## Refinamentos - Rodada 4
- [x] Botão "Copiar Tudo" no script (hook + fala completa + CTA + hashtags de uma vez)
- [x] Forçar áudio/fala sempre em PT-BR nos prompts Veo 3 (sem inglês)
- [x] Consistência visual da modelo: mesma roupa e aparência em todos os prompts Nano Banana e Veo 3
