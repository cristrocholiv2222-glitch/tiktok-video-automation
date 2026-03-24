import { z } from "zod";
import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { protectedProcedure, publicProcedure, router } from "./_core/trpc";
import { invokeLLM } from "./_core/llm";
import { storagePut } from "./storage";
import {
  createModel, getModelsByUserId, getModelById, deleteModel,
  createProduct, getProductsByUserId, getProductById, deleteProduct,
  createSession, getSessionsByUserId, getSessionById, updateSession, deleteSession,
  getDashboardStats,
  upsertUser, getUserByOpenId,
} from "./db";

// ─── Helpers ─────────────────────────────────────────────────────────────────

function randomSuffix() {
  return Math.random().toString(36).substring(2, 10);
}

// Detecta a categoria, ambiente e os benefícios principais com base no nome/categoria
function detectProductContext(productName: string, category?: string): { env: string; envDesc: string; categoryType: string; suggestedBenefits: string[] } {
  const name = (productName + " " + (category ?? "")).toLowerCase();

  if (name.match(/tênis|tenis|sapato|sandália|chinelo|calçado|shoe/))
    return { 
      env: "loja de calçados", 
      envDesc: "prateleiras brancas com tênis coloridos ao fundo, piso claro, iluminação clean",
      categoryType: "footwear",
      suggestedBenefits: ["Superleves", "Solado macio", "Material respirável", "Confortável", "Flexível", "Antiderrapante", "Uso múltiplo"]
    };
  if (name.match(/mochila|bolsa|bag|mala|viagem/))
    return { 
      env: "loja de acessórios", 
      envDesc: "prateleiras com bolsas e mochilas coloridas ao fundo, ambiente clean e moderno",
      categoryType: "accessories",
      suggestedBenefits: ["Design lindo", "Detalhes perfeitos", "Acabamento premium", "Costura reforçada", "Tecido resistente", "Grandona"]
    };
  if (name.match(/toalha|lençol|coberta|travesseiro|cama|mesa|banho|casa|decoração/))
    return { 
      env: "quarto ou banheiro luxuoso", 
      envDesc: "ambiente clean, decoração minimalista, iluminação natural",
      categoryType: "home",
      suggestedBenefits: ["Tamanho grande", "Qualidade premium", "Macia", "Seca bem", "Não arranha", "Acabamento de qualidade"]
    };
  if (name.match(/ferramenta|chave|furadeira|parafusadeira|tesoura|serra|motor/))
    return { 
      env: "oficina ou garagem", 
      envDesc: "bancada de trabalho organizada, painel de ferramentas ao fundo, iluminação forte",
      categoryType: "tools",
      suggestedBenefits: ["Força bruta", "Especificações técnicas", "Kit completo", "Baterias incluídas", "Capacidade de performance"]
    };
  if (name.match(/garrafa|copo|squeeze|térmica/))
    return { 
      env: "loja de artigos esportivos", 
      envDesc: "prateleiras coloridas com garrafas e acessórios esportivos ao fundo",
      categoryType: "fitness",
      suggestedBenefits: ["Mantém a temperatura", "Design ergonômico", "Material resistente", "Prático pro dia a dia"]
    };
  if (name.match(/roupa|camiseta|vestido|blusa|calça/))
    return { 
      env: "loja de roupas", 
      envDesc: "araras com roupas coloridas ao fundo, espelho grande, iluminação quente",
      categoryType: "fashion",
      suggestedBenefits: ["Tecido confortável", "Caimento perfeito", "Costura reforçada", "Versátil"]
    };
  if (name.match(/skincare|creme|sérum|maquiagem/))
    return { 
      env: "banheiro luxuoso", 
      envDesc: "bancada de mármore branco, produtos organizados, espelho iluminado",
      categoryType: "beauty",
      suggestedBenefits: ["Textura leve", "Absorção rápida", "Resultados visíveis", "Rende muito"]
    };

  return { 
    env: "loja moderna", 
    envDesc: "ambiente de loja clean e moderno, prateleiras organizadas ao fundo, iluminação profissional",
    categoryType: "general",
    suggestedBenefits: ["Qualidade premium", "Design moderno", "Prático", "Excelente custo-benefício"]
  };
}

// ─── Router ───────────────────────────────────────────────────────────────────

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),

  // ─── Models (Influencer personas) ──────────────────────────────────────────
  models: router({
    list: protectedProcedure.query(({ ctx }) =>
      getModelsByUserId(ctx.user.id)
    ),

    getById: protectedProcedure
      .input(z.object({ id: z.number() }))
      .query(({ ctx, input }) => getModelById(input.id, ctx.user.id)),

    create: protectedProcedure
      .input(z.object({
        name: z.string().min(1),
        imageUrl: z.string().url(),
        imageKey: z.string(),
        description: z.string().optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        const id = await createModel({ ...input, userId: ctx.user.id });
        return { id };
      }),

    uploadImage: protectedProcedure
      .input(z.object({
        filename: z.string(),
        contentType: z.string(),
        base64: z.string(),
      }))
      .mutation(async ({ ctx, input }) => {
        const buffer = Buffer.from(input.base64, "base64");
        const key = `models/${ctx.user.id}/${randomSuffix()}-${input.filename}`;
        const { url } = await storagePut(key, buffer, input.contentType);
        return { url, key };
      }),

    delete: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ ctx, input }) => {
        await deleteModel(input.id, ctx.user.id);
        return { success: true };
      }),
  }),

  // ─── Products ──────────────────────────────────────────────────────────────
  products: router({
    list: protectedProcedure.query(({ ctx }) =>
      getProductsByUserId(ctx.user.id)
    ),

    getById: protectedProcedure
      .input(z.object({ id: z.number() }))
      .query(({ ctx, input }) => getProductById(input.id, ctx.user.id)),

    create: protectedProcedure
      .input(z.object({
        name: z.string().min(1),
        imageUrl: z.string().url(),
        imageKey: z.string(),
        category: z.string().optional(),
        price: z.string().optional(),
        description: z.string().optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        const id = await createProduct({ ...input, userId: ctx.user.id });
        return { id };
      }),

    uploadImage: protectedProcedure
      .input(z.object({
        filename: z.string(),
        contentType: z.string(),
        base64: z.string(),
      }))
      .mutation(async ({ ctx, input }) => {
        const buffer = Buffer.from(input.base64, "base64");
        const key = `products/${ctx.user.id}/${randomSuffix()}-${input.filename}`;
        const { url } = await storagePut(key, buffer, input.contentType);
        return { url, key };
      }),

    delete: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ ctx, input }) => {
        await deleteProduct(input.id, ctx.user.id);
        return { success: true };
      }),
  }),

  // ─── Generation Sessions ───────────────────────────────────────────────────
  sessions: router({
    list: protectedProcedure.query(({ ctx }) =>
      getSessionsByUserId(ctx.user.id)
    ),

    getById: protectedProcedure
      .input(z.object({ id: z.number() }))
      .query(({ ctx, input }) => getSessionById(input.id, ctx.user.id)),

    delete: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ ctx, input }) => {
        await deleteSession(input.id, ctx.user.id);
        return { success: true };
      }),

    // Passo 1: criar sessão e gerar script + ambiente
    generateScript: protectedProcedure
      .input(z.object({
        modelId: z.number().optional(),
        productId: z.number(),
        videoMode: z.enum(["influencer", "product"]).default("influencer"),
        targetAudience: z.enum(["feminino", "masculino", "neutro"]).default("feminino"),
      }))
      .mutation(async ({ ctx, input }) => {
        const [model, product] = await Promise.all([
          input.modelId ? getModelById(input.modelId, ctx.user.id) : Promise.resolve(null),
          getProductById(input.productId, ctx.user.id),
        ]);
        if (input.videoMode === "influencer" && !model) throw new Error("Modelo não encontrada");
        if (!product) throw new Error("Produto não encontrado");

        // Criar sessão
        const sessionId = await createSession({
          userId: ctx.user.id,
          modelId: input.modelId ?? null,
          productId: input.productId,
          videoMode: input.videoMode,
          status: "generating",
        });

        const { env, envDesc, suggestedBenefits } = detectProductContext(product.name, product.category ?? undefined);

        try {
          const isInfluencer = input.videoMode === "influencer";
          
          // Configurações baseadas na Base de Conhecimento (Padrões extraídos de vídeos reais)
          const audienceMap = {
            feminino: "Fale diretamente com mulheres jovens brasileiras. Use 'meninas', 'gente', 'amiga'.",
            masculino: "Fale diretamente com homens jovens brasileiros. Use 'galera', 'cara', 'mano'.",
            neutro: "Fale para qualquer público. Use 'gente', 'pessoal', 'todo mundo'.",
          };
          const audienceInstruction = audienceMap[input.targetAudience];

          // Prompts dinâmicos por modo (Influencer vs Produto)
          const systemPrompt = isInfluencer 
            ? `Você é um especialista em marketing para TikTok Shop Brasil. 
Crie scripts de vídeo virais no estilo de uma influencer animada e autêntica, como se fosse uma amiga dando uma dica imperdível de promoção.
O tom deve ser: animado, autêntico, casual, empolgante e urgente.
PÚBLICO-ALVO: ${audienceInstruction}
SEMPRE em português brasileiro. NUNCA use inglês.
Retorne APENAS JSON válido, sem markdown, sem explicações.`
            : `Você é um especialista em marketing para TikTok Shop Brasil. 
Crie scripts de vídeo virais focados APENAS NO PRODUTO (sem aparecer pessoa). O tom deve ser de um especialista ou analista avaliando o custo-benefício.
O tom deve ser: focado em valor vs preço, sensorial (descrevendo conforto/uso), provocador e urgente.
PÚBLICO-ALVO: ${audienceInstruction}
SEMPRE em português brasileiro. NUNCA use inglês.
Retorne APENAS JSON válido, sem markdown, sem explicações.`;

          const userPrompt = isInfluencer
            ? `Produto: ${product.name}
Categoria: ${product.category ?? "geral"}
Descrição: ${product.description ?? "produto incrível"}
Ambiente do vídeo: ${env}
Benefícios sugeridos para focar: ${suggestedBenefits.join(", ")}

Crie um script de vídeo de 20-24 segundos para TikTok Shop no modo MODELO+PRODUTO.

PADRÃO DE SUCESSO COMPROVADO (SIGA ESTRITAMENTE):
1. HOOK (3-8s): Comece SEMPRE com "Gente" ou "Olha". Use emoção forte (surpresa, incredulidade). Ex: "Gente, não dá pra acreditar!", "Eu tô chocada!".
2. VALIDAÇÃO (2-5s): Confirme que a oferta é real. Ex: "Você entrou no vídeo certo hoje".
3. BENEFÍCIOS (4-8s): Mencione 3 a 4 benefícios principais de forma rápida e mencione uso múltiplo (ex: pra academia e dia a dia).
4. URGÊNCIA (2-4s): Crie urgência real. Ex: "O estoque some rápido", "Vai acabar rápido".
5. CTA (1-2s): SEMPRE use a frase exata: "Clica no carrinho laranja".

REGRAS OBRIGATÓRIAS:
- NUNCA mencione preço, valor exato, reais, R$, dinheiro ou qualquer número de custo.
- Isso evita violações de política do TikTok Shop quando o preço muda.

Retorne JSON com:
{
  "hook": "frase de abertura impactante com emoção forte",
  "script": "script completo seguindo o padrão de sucesso (20-24s)",
  "callToAction": "CTA final (deve conter 'Clica no carrinho laranja')",
  "hashtags": ["#tiktokshop", "#achadinhos", "#oferta", "mais 3-4 relevantes"],
  "environment": "${env}",
  "environmentDescription": "${envDesc}",
  "modelExpression": "descrição da expressão da modelo (ex: chocada, animada, sorrindo)"
}`
            : `Produto: ${product.name}
Categoria: ${product.category ?? "geral"}
Descrição: ${product.description ?? "produto incrível"}
Ambiente do vídeo: ${env}
Benefícios sugeridos para focar: ${suggestedBenefits.join(", ")}

Crie um script de vídeo de 15-23 segundos para TikTok Shop no modo SÓ PRODUTO (sem modelo aparecendo).

PADRÃO DE SUCESSO COMPROVADO (SIGA ESTRITAMENTE):
1. HOOK (2-6s): Foco em lógica de preço vs valor ou provocação. Ex: "Isso aqui não tem lógica nenhuma", "Se eu te falar o preço, você não acredita".
2. DEMONSTRAÇÃO (4-8s): Descreva sensações físicas (conforto, maciez) ou visual de movimento. Ex: "Dá pra ver no movimento como absorve o impacto".
3. VALIDAÇÃO (3-5s): Confirme a qualidade e construção do produto.
4. URGÊNCIA (2-3s): Foco em preço temporário ou estoque. Ex: "Esse conforto nesse preço não vai durar".
5. CTA (1-2s): SEMPRE use a frase exata: "Clica no carrinho laranja".

REGRAS OBRIGATÓRIAS:
- NUNCA mencione preço exato, reais, R$ ou valores numéricos. Fale apenas "preço absurdo", "muito barato".
- Foco total no produto, não mencione a pessoa que está gravando.

Retorne JSON com:
{
  "hook": "frase de abertura provocativa ou focada em valor",
  "script": "script completo focado no produto e sensações (15-23s)",
  "callToAction": "CTA final (deve conter 'Clica no carrinho laranja')",
  "hashtags": ["#tiktokshop", "#oferta", "mais 3-4 relevantes"],
  "environment": "${env}",
  "environmentDescription": "${envDesc}",
  "modelExpression": "não aplicável"
}`;

          const response = await invokeLLM({
            messages: [
              {
                role: "system",
                content: systemPrompt,
              },
              {
                role: "user",
                content: [
                  {
                    type: "text",
                    text: userPrompt,
                  },
                  {
                    type: "image_url",
                    image_url: { url: product.imageUrl, detail: "low" },
                  },
                ],
              },
            ],
            response_format: {
              type: "json_schema",
              json_schema: {
                name: "video_script",
                strict: true,
                schema: {
                  type: "object",
                  properties: {
                    hook: { type: "string" },
                    script: { type: "string" },
                    callToAction: { type: "string" },
                    hashtags: { type: "array", items: { type: "string" } },
                    environment: { type: "string" },
                    environmentDescription: { type: "string" },
                    modelExpression: { type: "string" },
                  },
                  required: ["hook", "script", "callToAction", "hashtags", "environment", "environmentDescription", "modelExpression"],
                  additionalProperties: false,
                },
              },
            },
          });

          const content = response.choices[0]?.message?.content;
          const data = typeof content === "string" ? JSON.parse(content) : content;

          await updateSession(sessionId, {
            script: data.script,
            hook: data.hook,
            callToAction: data.callToAction,
            hashtags: data.hashtags,
            environment: data.environment,
            environmentDescription: data.environmentDescription,
          });

          return { sessionId, ...data };
        } catch (err) {
          await updateSession(sessionId, { status: "error", errorMessage: String(err) });
          throw err;
        }
      }),

    // Passo 2: gerar prompts para Nano Banana
    generateNanaBanana: protectedProcedure
      .input(z.object({ sessionId: z.number() }))
      .mutation(async ({ ctx, input }) => {
        const session = await getSessionById(input.sessionId, ctx.user.id);
        if (!session) throw new Error("Sessão não encontrada");

        const [model, product] = await Promise.all([
          session.modelId ? getModelById(session.modelId, ctx.user.id) : Promise.resolve(null),
          getProductById(session.productId, ctx.user.id),
        ]);
        if (!product) throw new Error("Produto não encontrado");

        try {
          const isInfluencer = session.videoMode === "influencer";
          
          const systemPrompt = isInfluencer
            ? `Você é um especialista em criar prompts para o Nano Banana Pro (gerador de imagens do Google Flow).
Crie prompts em INGLÊS para gerar imagens fotorrealistas de uma influencer segurando/apresentando produtos.
IMPORTANTE: incorpore as instruções negativas DENTRO do próprio prompt usando a técnica inline, adicionando ao final do prompt frases como: "avoid blurry, avoid extra limbs, avoid bad anatomy, avoid text, avoid watermark, avoid multiple people, avoid empty hands, avoid different model appearance".
NÃO use campo separado de negative prompt — tudo deve estar em um único campo 'prompt'.
CONSISTÊNCIA VISUAL OBRIGATÓRIA: A modelo DEVE manter exatamente a mesma roupa, cor de cabelo, estilo de cabelo, tom de pele e aparência em TODOS os prompts gerados. Nunca mude a roupa ou aparência entre os prompts. Descreva a roupa detalhadamente no primeiro prompt e repita a mesma descrição em todos os outros.
Os prompts devem ser detalhados, técnicos e otimizados para o Nano Banana Pro.
Retorne APENAS JSON válido.`
            : `Você é um especialista em criar prompts para o Nano Banana Pro (gerador de imagens do Google Flow).
Crie prompts em INGLÊS para gerar imagens fotorrealistas focadas APENAS NO PRODUTO (sem pessoas).
IMPORTANTE: incorpore as instruções negativas DENTRO do próprio prompt usando a técnica inline, adicionando ao final do prompt frases como: "avoid people, avoid humans, avoid hands, avoid text, avoid watermark, avoid blurry, avoid bad composition".
NÃO use campo separado de negative prompt — tudo deve estar em um único campo 'prompt'.
FOCO TOTAL NO PRODUTO: O produto deve ser a estrela absoluta da imagem, em um ambiente bem iluminado e profissional.
Os prompts devem ser detalhados, técnicos e otimizados para o Nano Banana Pro.
Retorne APENAS JSON válido.`;

          const userPrompt = isInfluencer
            ? `Crie 3 prompts diferentes para o Nano Banana Pro para gerar imagens de uma influencer apresentando este produto.

Produto: ${product.name}
Ambiente: ${session.environment}
Descrição do ambiente: ${session.environmentDescription}
Expressão da modelo: ${(session.hashtags as string[] | null)?.[0] ?? "animada e sorridente"}

IMPORTANTE:
- Use a imagem da modelo fornecida como referência de aparência
- Use a imagem do produto fornecida como referência do produto
- A modelo deve estar SEGURANDO o produto visivelmente
- Formato vertical 9:16 (portrait)
- Estilo fotorrealista, qualidade de foto profissional
- Iluminação natural e ambiente autêntico

CONSISTÊNCIA VISUAL OBRIGATÓRIA: Todos os 3 prompts DEVEM descrever a modelo com EXATAMENTE a mesma roupa (ex: white casual top, blue jeans), mesmo cabelo (ex: straight dark brown hair), mesmo tom de pele e mesma aparência. Copie a descrição da roupa e aparência identicamente em todos os prompts.

TÉCNICA INLINE OBRIGATÓRIA: ao final de cada prompt, adicione sempre:
"avoid blurry, avoid distorted, avoid extra limbs, avoid bad anatomy, avoid text, avoid watermark, avoid multiple people, avoid empty hands, avoid different model appearance, avoid outfit change, avoid clothing change, avoid bad composition"

Retorne JSON:
{
  "prompts": [
    {
      "title": "nome curto do prompt",
      "prompt": "prompt completo em inglês para Nano Banana Pro (com instruções negativas inline no final)",
      "tip": "dica de uso no Flow"
    }
  ]
}`
            : `Crie 3 prompts diferentes para o Nano Banana Pro para gerar imagens focadas APENAS NESTE PRODUTO.

Produto: ${product.name}
Ambiente: ${session.environment}
Descrição do ambiente: ${session.environmentDescription}

IMPORTANTE:
- NENHUMA PESSOA, ROSTO OU MÃO DEVE APARECER
- Use a imagem do produto fornecida como referência
- O produto deve estar perfeitamente posicionado no ambiente
- Formato vertical 9:16 (portrait)
- Estilo fotorrealista, qualidade de foto profissional de estúdio/comercial
- Iluminação dramática/cinematográfica destacando o produto

Crie 3 ângulos diferentes:
1. Produto inteiro no ambiente
2. Close-up em detalhes/texturas
3. Ângulo dinâmico (low angle ou high angle)

TÉCNICA INLINE OBRIGATÓRIA: ao final de cada prompt, adicione sempre:
"avoid people, avoid humans, avoid faces, avoid hands, avoid blurry, avoid distorted, avoid text, avoid watermark, avoid bad composition"

Retorne JSON:
{
  "prompts": [
    {
      "title": "nome curto do prompt (ex: Close-up, Wide Angle)",
      "prompt": "prompt completo em inglês para Nano Banana Pro (com instruções negativas inline no final)",
      "tip": "dica de uso no Flow"
    }
  ]
}`;

          const response = await invokeLLM({
            messages: [
              {
                role: "system",
                content: systemPrompt,
              },
              {
                role: "user",
                content: [
                  {
                    type: "text",
                    text: userPrompt,
                  },
                  ...(isInfluencer && model ? [{ type: "image_url" as const, image_url: { url: model.imageUrl, detail: "low" as const } }] : []),
                  {
                    type: "image_url" as const,
                    image_url: { url: product.imageUrl, detail: "low" as const },
                  },
                ],
              },
            ],
            response_format: {
              type: "json_schema",
              json_schema: {
                name: "nano_banana_prompts",
                strict: true,
                schema: {
                  type: "object",
                  properties: {
                    prompts: {
                      type: "array",
                      items: {
                        type: "object",
                        properties: {
                          title: { type: "string" },
                          prompt: { type: "string" },
                          tip: { type: "string" },
                        },
                        required: ["title", "prompt", "tip"],
                        additionalProperties: false,
                      },
                    },
                  },
                  required: ["prompts"],
                  additionalProperties: false,
                },
              },
            },
          });

          const content = response.choices[0]?.message?.content;
          const data = typeof content === "string" ? JSON.parse(content) : content;

          await updateSession(input.sessionId, { nanaBananaPrompts: data.prompts });
          return data;
        } catch (err) {
          await updateSession(input.sessionId, { status: "error", errorMessage: String(err) });
          throw err;
        }
      }),

    // Passo 3: gerar prompts para Veo 3
    generateVeo3: protectedProcedure
      .input(z.object({ sessionId: z.number() }))
      .mutation(async ({ ctx, input }) => {
        const session = await getSessionById(input.sessionId, ctx.user.id);
        if (!session) throw new Error("Sessão não encontrada");

        const [model, product] = await Promise.all([
          session.modelId ? getModelById(session.modelId, ctx.user.id) : Promise.resolve(null),
          getProductById(session.productId, ctx.user.id),
        ]);
        if (!product) throw new Error("Produto não encontrado");

        try {
          const isInfluencer = session.videoMode === "influencer";
          
          const systemPrompt = isInfluencer
            ? `Você é um especialista em criar prompts para o Veo 3.1 (gerador de vídeos do Google Flow).
Crie prompts em INGLÊS para gerar vídeos de 5-8 segundos de uma influencer apresentando produtos para TikTok Shop.
REGRAS CRÍTICAS:
1. ÁUDIO SEMPRE EM PORTUGUÊS BRASILEIRO: O campo 'audioNote' DEVE SEMPRE conter a fala em português brasileiro (PT-BR). NUNCA em inglês. A fala deve ser natural, animada e no estilo de influencer brasileira.
2. CONSISTÊNCIA VISUAL: A modelo DEVE manter exatamente a mesma roupa, cabelo e aparência em TODOS os prompts. Descreva a roupa detalhadamente e repita a mesma descrição em todos os prompts.
3. No prompt em inglês, sempre inclua: 'The model speaks in Brazilian Portuguese' e descreva a fala entre aspas simples em português.
Os prompts devem ser cinematográficos, detalhados e otimizados para o Veo 3.1.
Retorne APENAS JSON válido.`
            : `Você é um especialista em criar prompts para o Veo 3.1 (gerador de vídeos do Google Flow).
Crie prompts em INGLÊS para gerar vídeos de 5-8 segundos focados APENAS NO PRODUTO (sem pessoas).
REGRAS CRÍTICAS:
1. ÁUDIO SEMPRE EM PORTUGUÊS BRASILEIRO: O campo 'audioNote' DEVE SEMPRE conter a narração em português brasileiro (PT-BR). NUNCA em inglês.
2. FOCO NO PRODUTO: Nenhuma pessoa, rosto ou mão deve aparecer no vídeo. Apenas o produto em detalhes cinematográficos.
3. MOVIMENTO: Descreva movimentos de câmera dinâmicos (pan, tilt, zoom in, slow motion) e detalhes de textura/material.
Os prompts devem ser cinematográficos, detalhados e otimizados para o Veo 3.1.
Retorne APENAS JSON válido.`;

          const userPrompt = isInfluencer
            ? `Crie 3-4 cenas diferentes para o Veo 3.1 para animar a influencer apresentando este produto.

Produto: ${product.name}
Script/Fala: ${session.script ?? ""}
Hook: ${session.hook ?? ""}
Ambiente: ${session.environment}
Descrição do ambiente: ${session.environmentDescription}

IMPORTANTE:
- Vídeo vertical 9:16, 5-8 segundos cada
- A modelo deve falar/gesticular naturalmente enquanto segura o produto
- Expressões faciais animadas e autênticas
- Movimento de câmera suave (leve zoom in ou pan)
- Qualidade cinematográfica, iluminação profissional
- OBRIGATÓRIO: inclua no prompt em inglês a fala em PT-BR entre aspas simples, ex: She says in Brazilian Portuguese: 'Gente, olha que incrível!'
- O campo audioNote DEVE ser em português brasileiro, nunca em inglês
- A modelo DEVE usar a mesma roupa em todas as cenas (descreva identicamente)
- Estilo: influencer de TikTok Shop brasileira
- Adicione ao final de cada prompt: 'avoid outfit change, avoid clothing change, avoid different appearance'

Retorne JSON:
{
  "prompts": [
    {
      "title": "nome da cena",
      "prompt": "prompt completo em inglês para Veo 3.1",
      "audioNote": "instrução de áudio/fala para esta cena em português",
      "duration": "duração recomendada em segundos",
      "tip": "dica de configuração no Flow"
    }
  ],
  "flowInstructions": "instruções passo a passo de como usar esses prompts no Google Flow com Auto Flow"
}`
            : `Crie 3-4 cenas diferentes para o Veo 3.1 focadas APENAS NESTE PRODUTO.

Produto: ${product.name}
Script/Narração: ${session.script ?? ""}
Hook: ${session.hook ?? ""}
Ambiente: ${session.environment}
Descrição do ambiente: ${session.environmentDescription}

IMPORTANTE:
- Vídeo vertical 9:16, 5-8 segundos cada
- NENHUMA PESSOA, ROSTO OU MÃO DEVE APARECER
- Foco em detalhes, texturas, design e qualidade do produto
- Movimentos de câmera: slow motion, macro shots, panning suave, rotação 360
- Qualidade cinematográfica, iluminação profissional, estilo comercial de TV
- O campo audioNote DEVE conter a narração correspondente em português brasileiro
- O áudio será uma narração em off (voiceover), então o vídeo foca apenas no visual do produto

Retorne JSON:
{
  "prompts": [
    {
      "title": "nome da cena (ex: Macro Shot, Slow Pan)",
      "prompt": "prompt completo em inglês para Veo 3.1 (descrevendo apenas o produto e câmera)",
      "audioNote": "narração em off correspondente a esta cena em português",
      "duration": "duração recomendada em segundos",
      "tip": "dica de configuração no Flow"
    }
  ],
  "flowInstructions": "instruções passo a passo de como usar esses prompts no Google Flow com Auto Flow"
}`;

          const response = await invokeLLM({
            messages: [
              {
                role: "system",
                content: systemPrompt,
              },
              {
                role: "user",
                content: [
                  {
                    type: "text",
                    text: userPrompt,
                  },
                  ...(isInfluencer && model ? [{ type: "image_url" as const, image_url: { url: model.imageUrl, detail: "low" as const } }] : []),
                  {
                    type: "image_url" as const,
                    image_url: { url: product.imageUrl, detail: "low" as const },
                  },
                ],
              },
            ],
            response_format: {
              type: "json_schema",
              json_schema: {
                name: "veo3_prompts",
                strict: true,
                schema: {
                  type: "object",
                  properties: {
                    prompts: {
                      type: "array",
                      items: {
                        type: "object",
                        properties: {
                          title: { type: "string" },
                          prompt: { type: "string" },
                          audioNote: { type: "string" },
                          duration: { type: "string" },
                          tip: { type: "string" },
                        },
                        required: ["title", "prompt", "audioNote", "duration", "tip"],
                        additionalProperties: false,
                      },
                    },
                    flowInstructions: { type: "string" },
                  },
                  required: ["prompts", "flowInstructions"],
                  additionalProperties: false,
                },
              },
            },
          });

          const content = response.choices[0]?.message?.content;
          const data = typeof content === "string" ? JSON.parse(content) : content;

          await updateSession(input.sessionId, {
            veo3Prompts: data.prompts,
            flowInstructions: data.flowInstructions,
            status: "completed",
          });

          return data;
        } catch (err) {
          await updateSession(input.sessionId, { status: "error", errorMessage: String(err) });
          throw err;
        }
      }),
  }),

  // ─── Batch Generation ───────────────────────────────────────────────────────────────────
  batch: router({
    // Inicia uma sessão batch: cria registros para todos os produtos e retorna os IDs
    start: protectedProcedure
      .input(z.object({
        items: z.array(z.object({
          productId: z.number(),
          modelId: z.number().optional(),
          videoMode: z.enum(["influencer", "product"]).default("influencer"),
        })),
        targetAudience: z.enum(["feminino", "masculino", "neutro"]).default("feminino"),
      }))
      .mutation(async ({ ctx, input }) => {
        const sessionIds: number[] = [];
        for (const item of input.items) {
          const id = await createSession({
            userId: ctx.user.id,
            modelId: item.modelId ?? null,
            productId: item.productId,
            videoMode: item.videoMode,
            status: "pending",
          });
          sessionIds.push(id);
        }
        return { sessionIds, targetAudience: input.targetAudience };
      }),

    // Processa uma única sessão batch (script + nano banana + veo3) em uma chamada
    processOne: protectedProcedure
      .input(z.object({
        sessionId: z.number(),
        targetAudience: z.enum(["feminino", "masculino", "neutro"]).default("feminino"),
      }))
      .mutation(async ({ ctx, input }) => {
        const session = await getSessionById(input.sessionId, ctx.user.id);
        if (!session) throw new Error("Sessão não encontrada");

        const [model, product] = await Promise.all([
          session.modelId ? getModelById(session.modelId, ctx.user.id) : Promise.resolve(null),
          getProductById(session.productId, ctx.user.id),
        ]);
        if (!product) throw new Error("Produto não encontrado");

        await updateSession(input.sessionId, { status: "generating" });

        const { env, envDesc, suggestedBenefits } = detectProductContext(product.name, product.category ?? undefined);
        const audienceMap = {
          feminino: "Fale diretamente com mulheres jovens brasileiras. Use 'meninas', 'gente', 'amiga'.",
          masculino: "Fale diretamente com homens jovens brasileiros. Use 'galera', 'cara', 'mano'.",
          neutro: "Fale para qualquer público. Use 'gente', 'pessoal', 'todo mundo'.",
        };
        const audienceInstruction = audienceMap[input.targetAudience];

        try {
          // PASSO 1: Script
          const isInfluencer = session.videoMode === "influencer";
          
          const systemPrompt = isInfluencer 
            ? `Você é um especialista em marketing para TikTok Shop Brasil. 
Crie scripts de vídeo virais no estilo de uma influencer animada e autêntica, como se fosse uma amiga dando uma dica imperdível de promoção.
O tom deve ser: animado, autêntico, casual, empolgante e urgente.
PÚBLICO-ALVO: ${audienceInstruction}
SEMPRE em português brasileiro. NUNCA use inglês.
Retorne APENAS JSON válido.`
            : `Você é um especialista em marketing para TikTok Shop Brasil. 
Crie scripts de vídeo virais focados APENAS NO PRODUTO (sem aparecer pessoa). O tom deve ser de um especialista ou analista avaliando o custo-benefício.
O tom deve ser: focado em valor vs preço, sensorial (descrevendo conforto/uso), provocador e urgente.
PÚBLICO-ALVO: ${audienceInstruction}
SEMPRE em português brasileiro. NUNCA use inglês.
Retorne APENAS JSON válido.`;

          const userPrompt = isInfluencer
            ? `Produto: ${product.name}\nCategoria: ${product.category ?? "geral"}\nDescrição: ${product.description ?? "produto incrível"}\nAmbiente: ${env}\nBenefícios sugeridos: ${suggestedBenefits.join(", ")}\n\nModo: MODELO+PRODUTO (20-24s).\nREGRAS: Hook com emoção (ex: "Gente, não dá pra acreditar"). 3-4 benefícios. Urgência. CTA: "Clica no carrinho laranja". NUNCA mencione preço/R$.\n\nRetorne JSON: {"hook":"...","script":"...","callToAction":"...","hashtags":[...],"environment":"${env}","environmentDescription":"${envDesc}","modelExpression":"..."}`
            : `Produto: ${product.name}\nCategoria: ${product.category ?? "geral"}\nDescrição: ${product.description ?? "produto incrível"}\nAmbiente: ${env}\nBenefícios sugeridos: ${suggestedBenefits.join(", ")}\n\nModo: SÓ PRODUTO (15-23s).\nREGRAS: Hook focado em preço vs valor (ex: "Isso não tem lógica"). Foco em conforto/sensações. Urgência. CTA: "Clica no carrinho laranja". NUNCA mencione preço/R$ exato. Nenhuma pessoa deve aparecer.\n\nRetorne JSON: {"hook":"...","script":"...","callToAction":"...","hashtags":[...],"environment":"${env}","environmentDescription":"${envDesc}","modelExpression":"não aplicável"}`;

          const scriptRes = await invokeLLM({
            messages: [
              {
                role: "system",
                content: systemPrompt,
              },
              {
                role: "user",
                content: [
                  {
                    type: "text",
                    text: userPrompt,
                  },
                  { type: "image_url" as const, image_url: { url: product.imageUrl, detail: "low" as const } },
                ],
              },
            ],
            response_format: {
              type: "json_schema",
              json_schema: {
                name: "video_script",
                strict: true,
                schema: {
                  type: "object",
                  properties: {
                    hook: { type: "string" }, script: { type: "string" }, callToAction: { type: "string" },
                    hashtags: { type: "array", items: { type: "string" } },
                    environment: { type: "string" }, environmentDescription: { type: "string" }, modelExpression: { type: "string" },
                  },
                  required: ["hook", "script", "callToAction", "hashtags", "environment", "environmentDescription", "modelExpression"],
                  additionalProperties: false,
                },
              },
            },
          });
          const scriptContent = scriptRes.choices[0]?.message?.content;
          const scriptData = typeof scriptContent === "string" ? JSON.parse(scriptContent) : scriptContent;
          await updateSession(input.sessionId, {
            script: scriptData.script, hook: scriptData.hook, callToAction: scriptData.callToAction,
            hashtags: scriptData.hashtags, environment: scriptData.environment, environmentDescription: scriptData.environmentDescription,
          });

          // PASSO 2: Nano Banana
          const nanaSystemPrompt = isInfluencer
            ? `Você é um especialista em criar prompts para o Nano Banana Pro (Google Flow).
Crie prompts em INGLÊS para imagens fotorrealistas de influencer com produto.
Incorpore instruções negativas INLINE no prompt: adicione ao final "avoid blurry, avoid extra limbs, avoid bad anatomy, avoid text, avoid watermark, avoid multiple people, avoid empty hands".
Retorne APENAS JSON válido.`
            : `Você é um especialista em criar prompts para o Nano Banana Pro (Google Flow).
Crie prompts em INGLÊS para imagens fotorrealistas focadas APENAS NO PRODUTO (sem pessoas).
Incorpore instruções negativas INLINE no prompt: adicione ao final "avoid people, avoid humans, avoid hands, avoid text, avoid watermark, avoid blurry".
Retorne APENAS JSON válido.`;

          const nanaUserPrompt = isInfluencer
            ? `Produto: ${product.name}. Ambiente: ${scriptData.environment}. Expressão: ${scriptData.modelExpression}.\nCrie 3 prompts Nano Banana Pro (formato 9:16, fotorrealista, modelo segurando produto).\nJSON: {"prompts":[{"title":"...","prompt":"...","tip":"..."}]}`
            : `Produto: ${product.name}. Ambiente: ${scriptData.environment}.\nCrie 3 prompts Nano Banana Pro (formato 9:16, fotorrealista, APENAS O PRODUTO, sem pessoas).\nJSON: {"prompts":[{"title":"...","prompt":"...","tip":"..."}]}`;

          const nanaRes = await invokeLLM({
            messages: [
              {
                role: "system",
                content: nanaSystemPrompt,
              },
              {
                role: "user",
                content: [
                  {
                    type: "text",
                    text: nanaUserPrompt,
                  },
                  ...(isInfluencer && model ? [{ type: "image_url" as const, image_url: { url: model.imageUrl, detail: "low" as const } }] : []),
                  { type: "image_url" as const, image_url: { url: product.imageUrl, detail: "low" as const } },
                ],
              },
            ],
            response_format: {
              type: "json_schema",
              json_schema: {
                name: "nano_banana_prompts",
                strict: true,
                schema: {
                  type: "object",
                  properties: {
                    prompts: {
                      type: "array",
                      items: {
                        type: "object",
                        properties: { title: { type: "string" }, prompt: { type: "string" }, tip: { type: "string" } },
                        required: ["title", "prompt", "tip"],
                        additionalProperties: false,
                      },
                    },
                  },
                  required: ["prompts"],
                  additionalProperties: false,
                },
              },
            },
          });
          const nanaContent = nanaRes.choices[0]?.message?.content;
          const nanaData = typeof nanaContent === "string" ? JSON.parse(nanaContent) : nanaContent;
          await updateSession(input.sessionId, { nanaBananaPrompts: nanaData.prompts });

          // PASSO 3: Veo 3
          const veoSystemPrompt = isInfluencer
            ? `Você é um especialista em criar prompts para o Veo 3.1 (Google Flow).
Crie prompts cinemáticos em INGLÊS para vídeos verticais 9:16 de TikTok Shop.
REGRAS CRÍTICAS: O campo 'audioNote' DEVE conter a fala em português brasileiro (PT-BR). NUNCA em inglês.
A modelo DEVE manter exatamente a mesma roupa e aparência em todos os prompts.
Retorne APENAS JSON válido.`
            : `Você é um especialista em criar prompts para o Veo 3.1 (Google Flow).
Crie prompts cinemáticos em INGLÊS focados APENAS NO PRODUTO (sem pessoas).
REGRAS CRÍTICAS: O campo 'audioNote' DEVE conter a narração em português brasileiro (PT-BR). NUNCA em inglês.
Nenhuma pessoa, rosto ou mão deve aparecer. Apenas detalhes cinematográficos do produto.
Retorne APENAS JSON válido.`;

          const veoUserPrompt = isInfluencer
            ? `Produto: ${product.name}. Script: "${scriptData.script}". Ambiente: ${scriptData.environment}.\nCrie 4 prompts Veo 3.1 (cenas de 5-8s cada) para a influencer apresentando o produto.\nInclua a fala PT-BR no prompt em inglês entre aspas simples.\nJSON: {"prompts":[{"title":"...","prompt":"...","audioNote":"fala PT-BR desta cena","duration":6,"tip":"..."}],"flowInstructions":"..."}`
            : `Produto: ${product.name}. Script: "${scriptData.script}". Ambiente: ${scriptData.environment}.\nCrie 4 prompts Veo 3.1 (cenas de 5-8s cada) focadas APENAS NO PRODUTO (sem pessoas).\nFoco em detalhes, texturas e movimentos de câmera.\nJSON: {"prompts":[{"title":"...","prompt":"...","audioNote":"narração PT-BR desta cena","duration":6,"tip":"..."}],"flowInstructions":"..."}`;

          const veoRes = await invokeLLM({
            messages: [
              {
                role: "system",
                content: veoSystemPrompt,
              },
              {
                role: "user",
                content: [
                  {
                    type: "text",
                    text: veoUserPrompt,
                  },
                  ...(isInfluencer && model ? [{ type: "image_url" as const, image_url: { url: model.imageUrl, detail: "low" as const } }] : []),
                  { type: "image_url" as const, image_url: { url: product.imageUrl, detail: "low" as const } },
                ],
              },
            ],
            response_format: {
              type: "json_schema",
              json_schema: {
                name: "veo3_prompts",
                strict: true,
                schema: {
                  type: "object",
                  properties: {
                    prompts: {
                      type: "array",
                      items: {
                        type: "object",
                        properties: {
                          title: { type: "string" }, prompt: { type: "string" },
                          audioNote: { type: "string" }, duration: { type: "number" }, tip: { type: "string" },
                        },
                        required: ["title", "prompt", "audioNote", "duration", "tip"],
                        additionalProperties: false,
                      },
                    },
                    flowInstructions: { type: "string" },
                  },
                  required: ["prompts", "flowInstructions"],
                  additionalProperties: false,
                },
              },
            },
          });
          const veoContent = veoRes.choices[0]?.message?.content;
          const veoData = typeof veoContent === "string" ? JSON.parse(veoContent) : veoContent;
          await updateSession(input.sessionId, {
            veo3Prompts: veoData.prompts,
            flowInstructions: veoData.flowInstructions,
            status: "completed",
          });

          return {
            sessionId: input.sessionId,
            productName: product.name,
            script: scriptData,
            nanaBanana: nanaData,
            veo3: veoData,
          };
        } catch (err) {
          await updateSession(input.sessionId, { status: "error", errorMessage: String(err) });
          throw err;
        }
      }),
  }),

  // ─── Dashboard ───────────────────────────────────────────────────────────────────
  dashboard: router({
    stats: protectedProcedure.query(({ ctx }) =>
      getDashboardStats(ctx.user.id)
    ),
  }),
});

export type AppRouter = typeof appRouter;
