import { int, mysqlEnum, mysqlTable, text, timestamp, varchar, json, boolean } from "drizzle-orm/mysql-core";

export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

// Modelos (influencers IA) cadastradas pelo usuário
export const models = mysqlTable("models", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  imageUrl: text("imageUrl").notNull(),
  imageKey: varchar("imageKey", { length: 500 }).notNull(),
  description: text("description"), // ex: "Loira, jovem, estilo casual"
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Model = typeof models.$inferSelect;
export type InsertModel = typeof models.$inferInsert;

// Produtos do TikTok Shop
export const products = mysqlTable("products", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  imageUrl: text("imageUrl").notNull(),
  imageKey: varchar("imageKey", { length: 500 }).notNull(),
  category: varchar("category", { length: 100 }),
  price: varchar("price", { length: 50 }),
  description: text("description"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Product = typeof products.$inferSelect;
export type InsertProduct = typeof products.$inferInsert;

// Sessões de geração: modelo + produto → script + prompts
export const generationSessions = mysqlTable("generation_sessions", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  modelId: int("modelId"),
  productId: int("productId").notNull(),
  videoMode: mysqlEnum("videoMode", ["influencer", "product"]).default("influencer").notNull(),
  status: mysqlEnum("status", ["pending", "generating", "completed", "error"]).default("pending").notNull(),

  // Script gerado pela IA
  script: text("script"),           // fala completa da modelo
  hook: text("hook"),               // frase de abertura impactante
  callToAction: text("callToAction"), // CTA final
  hashtags: json("hashtags"),       // array de hashtags

  // Contexto gerado pela IA
  environment: varchar("environment", { length: 255 }), // ex: "loja de esportes"
  environmentDescription: text("environmentDescription"), // descrição detalhada do ambiente

  // Prompts para Nano Banana (geração de imagem)
  nanaBananaPrompts: json("nanaBananaPrompts"), // array de prompts de imagem

  // Prompts para Veo 3 (geração de vídeo)
  veo3Prompts: json("veo3Prompts"), // array de prompts de vídeo

  // Instruções de uso no Flow
  flowInstructions: text("flowInstructions"),

  errorMessage: text("errorMessage"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type GenerationSession = typeof generationSessions.$inferSelect;
export type InsertGenerationSession = typeof generationSessions.$inferInsert;

// Histórico de performance para aprendizado da IA
export const performanceHistory = mysqlTable("performance_history", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  sessionId: int("sessionId").notNull(),
  views: int("views").default(0).notNull(),
  likes: int("likes").default(0).notNull(),
  sales: int("sales").default(0).notNull(),
  isWinner: boolean("isWinner").default(false).notNull(), // Marca se este padrão foi muito bem-sucedido
  notes: text("notes"), // Feedback do usuário
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type PerformanceHistory = typeof performanceHistory.$inferSelect;
export type InsertPerformanceHistory = typeof performanceHistory.$inferInsert;
