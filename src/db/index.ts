import { drizzle } from 'drizzle-orm/mysql2'
import mysql from 'mysql2/promise'
import { dbConfig } from './config'

const g = globalThis as unknown as { pool?: mysql.Pool }
const cfg = dbConfig()
const pool = g.pool ?? (typeof cfg === 'string' ? mysql.createPool(cfg) : mysql.createPool(cfg))
if (process.env.NODE_ENV !== 'production') g.pool = pool

export const db = drizzle(pool, { casing: 'snake_case' })
