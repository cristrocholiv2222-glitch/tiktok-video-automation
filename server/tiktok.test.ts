import { describe, expect, it, vi } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

vi.mock("./db", () => ({
  upsertUser: vi.fn(),
  getUserByOpenId: vi.fn(),
  getModelsByUserId: vi.fn().mockResolvedValue([]),
  getModelById: vi.fn().mockResolvedValue({
    id: 1, userId: 1, name: "Amanda", imageUrl: "https://cdn.example.com/model.jpg",
    imageKey: "models/1/model.jpg", description: "Loira jovem",
    createdAt: new Date(), updatedAt: new Date(),
  }),
  createModel: vi.fn().mockResolvedValue(1),
  deleteModel: vi.fn().mockResolvedValue(undefined),
  getProductsByUserId: vi.fn().mockResolvedValue([]),
  getProductById: vi.fn().mockResolvedValue({
    id: 1, userId: 1, name: "Kit Garrafas 3 pecas", imageUrl: "https://cdn.example.com/product.jpg",
    imageKey: "products/1/product.jpg", category: "casa", price: "R$27,90",
    description: "Kit com 3 garrafas coloridas", createdAt: new Date(), updatedAt: new Date(),
  }),
  createProduct: vi.fn().mockResolvedValue(1),
  deleteProduct: vi.fn().mockResolvedValue(undefined),
  getSessionsByUserId: vi.fn().mockResolvedValue([]),
  getSessionById: vi.fn().mockResolvedValue({
    id: 1, userId: 1, modelId: 1, productId: 1, videoMode: "influencer",
    status: "completed", script: "Gente, olha essa promocao maluca!",
    hook: "Gente, nao da pra acreditar!", callToAction: "Clica no carrinho laranja!",
    hashtags: ["#tiktokshop", "#achadinhos"], environment: "loja de artigos esportivos",
    environmentDescription: "prateleiras coloridas ao fundo",
    nanaBananaPrompts: null, veo3Prompts: null, flowInstructions: null,
    errorMessage: null, createdAt: new Date(), updatedAt: new Date(),
  }),
  createSession: vi.fn().mockResolvedValue(1),
  updateSession: vi.fn().mockResolvedValue(undefined),
  deleteSession: vi.fn().mockResolvedValue(undefined),
  getDashboardStats: vi.fn().mockResolvedValue({ totalModels: 2, totalProducts: 5, totalSessions: 10, completedSessions: 8 }),
}));

vi.mock("./storage", () => ({
  storagePut: vi.fn().mockResolvedValue({ url: "https://cdn.example.com/file.jpg", key: "file.jpg" }),
}));

vi.mock("./_core/llm", () => ({
  invokeLLM: vi.fn().mockResolvedValue({
    choices: [{
      message: {
        content: JSON.stringify({
          hook: "Gente, nao da pra acreditar no preco!",
          script: "Gente, olha essa promocao maluca. Kit com tres garrafas por menos de R$27.",
          callToAction: "Clica no carrinho laranja agora!",
          hashtags: ["#tiktokshop", "#achadinhos", "#oferta"],
          environment: "loja de artigos esportivos",
          environmentDescription: "prateleiras coloridas com garrafas ao fundo",
          modelExpression: "animada e sorridente",
          prompts: [{ title: "Cena Principal", prompt: "Young Brazilian woman holding product...", negativePrompt: "blurry", tip: "Use como referencia a foto da modelo" }],
          flowInstructions: "1. Abra o Google Flow\n2. Cole o prompt\n3. Gere o video",
          audioNote: "Fale animada e empolgada",
          duration: "8",
        }),
      },
    }],
  }),
}));

function createAuthContext(): TrpcContext {
  return {
    user: {
      id: 1, openId: "test-user", email: "test@example.com", name: "Test User",
      loginMethod: "manus", role: "user", createdAt: new Date(), updatedAt: new Date(), lastSignedIn: new Date(),
    },
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: vi.fn() } as unknown as TrpcContext["res"],
  };
}

describe("auth router", () => {
  it("logout clears session cookie", async () => {
    const ctx = createAuthContext();
    const clearedCookies: string[] = [];
    (ctx.res.clearCookie as any) = (name: string) => clearedCookies.push(name);
    const caller = appRouter.createCaller(ctx);
    const result = await caller.auth.logout();
    expect(result.success).toBe(true);
    expect(clearedCookies).toHaveLength(1);
  });

  it("me returns authenticated user", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);
    const user = await caller.auth.me();
    expect(user?.id).toBe(1);
  });
});

describe("models router", () => {
  it("list returns array", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);
    const models = await caller.models.list();
    expect(Array.isArray(models)).toBe(true);
  });

  it("create model returns id", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);
    const result = await caller.models.create({
      name: "Amanda",
      imageUrl: "https://cdn.example.com/model.jpg",
      imageKey: "models/1/model.jpg",
    });
    expect(result.id).toBe(1);
  });

  it("uploadImage stores file in S3", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);
    const result = await caller.models.uploadImage({
      filename: "model.jpg",
      contentType: "image/jpeg",
      base64: Buffer.from("fake").toString("base64"),
    });
    expect(result.url).toContain("https://");
  });
});

describe("products router", () => {
  it("list returns array", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);
    const products = await caller.products.list();
    expect(Array.isArray(products)).toBe(true);
  });

  it("create product returns id", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);
    const result = await caller.products.create({
      name: "Kit Garrafas",
      imageUrl: "https://cdn.example.com/product.jpg",
      imageKey: "products/1/product.jpg",
      price: "R$27,90",
    });
    expect(result.id).toBe(1);
  });
});

describe("sessions router", () => {
  it("list returns array", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);
    const sessions = await caller.sessions.list();
    expect(Array.isArray(sessions)).toBe(true);
  });

  it("getById returns session", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);
    const session = await caller.sessions.getById({ id: 1 });
    expect(session?.videoMode).toBe("influencer");
  });

  it("generateScript influencer mode returns script", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);
    const result = await caller.sessions.generateScript({
      productId: 1, modelId: 1, videoMode: "influencer",
    });
    expect(result.sessionId).toBe(1);
    expect(result.hook).toBeDefined();
    expect(result.script).toBeDefined();
  });

  it("generateScript product mode works without model", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);
    const result = await caller.sessions.generateScript({
      productId: 1, videoMode: "product",
    });
    expect(result.sessionId).toBe(1);
    expect(result.hook).toBeDefined();
  });
});

describe("dashboard router", () => {
  it("stats returns metrics", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);
    const stats = await caller.dashboard.stats();
    expect(stats.totalModels).toBe(2);
    expect(stats.totalProducts).toBe(5);
    expect(stats.completedSessions).toBe(8);
  });
});
