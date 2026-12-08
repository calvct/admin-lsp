import { drizzle } from 'drizzle-orm/mysql2'
import mysql from 'mysql2/promise'

const g = globalThis as unknown as { pool?: mysql.Pool }
const pool = g.pool ?? mysql.createPool(process.env.DATABASE_URL!)
if (process.env.NODE_ENV !== 'production') g.pool = pool

export const db = drizzle(pool, { casing: 'snake_case' })
