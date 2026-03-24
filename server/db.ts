import { eq, and, desc } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import {
  users, InsertUser,
  models, InsertModel, Model,
  products, InsertProduct, Product,
  generationSessions, InsertGenerationSession, GenerationSession,
} from "../drizzle/schema";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

// ─── Users ───────────────────────────────────────────────────────────────────

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) throw new Error("User openId is required for upsert");
  const db = await getDb();
  if (!db) { console.warn("[Database] Cannot upsert user: database not available"); return; }
  try {
    const values: InsertUser = { openId: user.openId };
    const updateSet: Record<string, unknown> = {};
    const textFields = ["name", "email", "loginMethod"] as const;
    textFields.forEach((field) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    });
    if (user.lastSignedIn !== undefined) { values.lastSignedIn = user.lastSignedIn; updateSet.lastSignedIn = user.lastSignedIn; }
    if (user.role !== undefined) { values.role = user.role; updateSet.role = user.role; }
    else if (user.openId === ENV.ownerOpenId) { values.role = 'admin'; updateSet.role = 'admin'; }
    if (!values.lastSignedIn) values.lastSignedIn = new Date();
    if (Object.keys(updateSet).length === 0) updateSet.lastSignedIn = new Date();
    await db.insert(users).values(values).onDuplicateKeyUpdate({ set: updateSet });
  } catch (error) { console.error("[Database] Failed to upsert user:", error); throw error; }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

// ─── Models (Influencer personas) ────────────────────────────────────────────

export async function createModel(data: InsertModel): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(models).values(data);
  return (result[0] as { insertId: number }).insertId;
}

export async function getModelsByUserId(userId: number): Promise<Model[]> {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(models).where(eq(models.userId, userId)).orderBy(desc(models.createdAt));
}

export async function getModelById(id: number, userId: number): Promise<Model | undefined> {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(models).where(and(eq(models.id, id), eq(models.userId, userId))).limit(1);
  return result[0];
}

export async function deleteModel(id: number, userId: number): Promise<void> {
  const db = await getDb();
  if (!db) return;
  await db.delete(models).where(and(eq(models.id, id), eq(models.userId, userId)));
}

// ─── Products ────────────────────────────────────────────────────────────────

export async function createProduct(data: InsertProduct): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(products).values(data);
  return (result[0] as { insertId: number }).insertId;
}

export async function getProductsByUserId(userId: number): Promise<Product[]> {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(products).where(eq(products.userId, userId)).orderBy(desc(products.createdAt));
}

export async function getProductById(id: number, userId: number): Promise<Product | undefined> {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(products).where(and(eq(products.id, id), eq(products.userId, userId))).limit(1);
  return result[0];
}

export async function deleteProduct(id: number, userId: number): Promise<void> {
  const db = await getDb();
  if (!db) return;
  await db.delete(products).where(and(eq(products.id, id), eq(products.userId, userId)));
}

// ─── Generation Sessions ─────────────────────────────────────────────────────

export async function createSession(data: InsertGenerationSession): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(generationSessions).values(data);
  return (result[0] as { insertId: number }).insertId;
}

export async function getSessionsByUserId(userId: number): Promise<GenerationSession[]> {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(generationSessions).where(eq(generationSessions.userId, userId)).orderBy(desc(generationSessions.createdAt));
}

export async function getSessionById(id: number, userId: number): Promise<GenerationSession | undefined> {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(generationSessions).where(and(eq(generationSessions.id, id), eq(generationSessions.userId, userId))).limit(1);
  return result[0];
}

export async function updateSession(id: number, data: Partial<InsertGenerationSession>): Promise<void> {
  const db = await getDb();
  if (!db) return;
  await db.update(generationSessions).set({ ...data, updatedAt: new Date() }).where(eq(generationSessions.id, id));
}

export async function deleteSession(id: number, userId: number): Promise<void> {
  const db = await getDb();
  if (!db) return;
  await db.delete(generationSessions).where(and(eq(generationSessions.id, id), eq(generationSessions.userId, userId)));
}

export async function getDashboardStats(userId: number) {
  const db = await getDb();
  if (!db) return { totalModels: 0, totalProducts: 0, totalSessions: 0, completedSessions: 0 };
  const [modelList, productList, sessionList] = await Promise.all([
    db.select().from(models).where(eq(models.userId, userId)),
    db.select().from(products).where(eq(products.userId, userId)),
    db.select().from(generationSessions).where(eq(generationSessions.userId, userId)),
  ]);
  return {
    totalModels: modelList.length,
    totalProducts: productList.length,
    totalSessions: sessionList.length,
    completedSessions: sessionList.filter(s => s.status === "completed").length,
  };
}

// ─── Performance History ──────────────────────────────────────────────────────

import { performanceHistory, InsertPerformanceHistory, PerformanceHistory } from "../drizzle/schema";

export async function createPerformanceRecord(data: InsertPerformanceHistory): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const [result] = await db.insert(performanceHistory).values(data);
  return result.insertId;
}

export async function getBestPerformingScripts(userId: number, limit: number = 5): Promise<any[]> {
  const db = await getDb();
  if (!db) return [];
  
  const records = await db.select({
    views: performanceHistory.views,
    sales: performanceHistory.sales,
    isWinner: performanceHistory.isWinner,
    script: generationSessions.script,
    hook: generationSessions.hook,
    environment: generationSessions.environment,
    videoMode: generationSessions.videoMode
  })
  .from(performanceHistory)
  .innerJoin(generationSessions, eq(performanceHistory.sessionId, generationSessions.id))
  .where(eq(performanceHistory.userId, userId))
  .orderBy(desc(performanceHistory.views))
  .limit(limit);
  
  return records;
}
