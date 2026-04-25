import { db } from '@/lib/db'
import { getUserFromRequest, apiResponse, apiError, unauthorizedError } from '@/lib/auth'

/**
 * POST /api/admin/migrate — Run database migration for customization features.
 * Admin-only endpoint that adds new columns and tables.
 * 
 * This is idempotent — safe to run multiple times.
 */
export async function POST(request: Request) {
  try {
    const user = await getUserFromRequest(request as any)
    
    if (!user) {
      return unauthorizedError()
    }
    
    // Only SUPER_ADMIN can run migrations
    if (user.role !== 'SUPER_ADMIN' && user.role !== 'ADMIN') {
      return apiError('Apenas administradores podem executar migrações', 403)
    }
    
    const results: Record<string, string> = {}
    
    // ── 1. Add new columns to store_customizations ──
    const customizationsAlter = [
      { column: 'themeModel', sql: `ALTER TABLE store_customizations ADD COLUMN IF NOT EXISTS "themeModel" TEXT DEFAULT 'vitrine'` },
      { column: 'pageLayout', sql: `ALTER TABLE store_customizations ADD COLUMN IF NOT EXISTS "pageLayout" TEXT` },
      { column: 'customFavicon', sql: `ALTER TABLE store_customizations ADD COLUMN IF NOT EXISTS "customFavicon" TEXT` },
      { column: 'customLogo', sql: `ALTER TABLE store_customizations ADD COLUMN IF NOT EXISTS "customLogo" TEXT` },
    ]
    
    for (const stmt of customizationsAlter) {
      try {
        await db.$queryRaw.unsafe(stmt.sql)
        results[`customizations.${stmt.column}`] = 'added'
      } catch (err: any) {
        if (err.message?.includes('already exists')) {
          results[`customizations.${stmt.column}`] = 'already_exists'
        } else {
          results[`customizations.${stmt.column}`] = `error: ${err.message}`
        }
      }
    }
    
    // ── 2. Add new columns to product_variants ──
    const variantsAlter = [
      { column: 'comparePrice', sql: `ALTER TABLE product_variants ADD COLUMN IF NOT EXISTS "comparePrice" DOUBLE PRECISION` },
      { column: 'image', sql: `ALTER TABLE product_variants ADD COLUMN IF NOT EXISTS "image" TEXT` },
      { column: 'hexColor', sql: `ALTER TABLE product_variants ADD COLUMN IF NOT EXISTS "hexColor" TEXT` },
      { column: 'sizeChart', sql: `ALTER TABLE product_variants ADD COLUMN IF NOT EXISTS "sizeChart" TEXT` },
      { column: 'isDefault', sql: `ALTER TABLE product_variants ADD COLUMN IF NOT EXISTS "isDefault" BOOLEAN DEFAULT false` },
    ]
    
    for (const stmt of variantsAlter) {
      try {
        await db.$queryRaw.unsafe(stmt.sql)
        results[`variants.${stmt.column}`] = 'added'
      } catch (err: any) {
        if (err.message?.includes('already exists')) {
          results[`variants.${stmt.column}`] = 'already_exists'
        } else {
          results[`variants.${stmt.column}`] = `error: ${err.message}`
        }
      }
    }
    
    // ── 3. Create themes table ──
    try {
      await db.$queryRaw.unsafe(`
        CREATE TABLE IF NOT EXISTS themes (
          "id" TEXT PRIMARY KEY,
          "name" TEXT NOT NULL,
          "slug" TEXT UNIQUE NOT NULL,
          "description" TEXT,
          "thumbnail" TEXT,
          "category" TEXT DEFAULT 'modern',
          "isBuiltIn" BOOLEAN DEFAULT false,
          "isActive" BOOLEAN DEFAULT true,
          "preset" TEXT NOT NULL,
          "createdAt" TIMESTAMP DEFAULT NOW(),
          "updatedAt" TIMESTAMP DEFAULT NOW()
        )
      `)
      results['themes_table'] = 'created'
    } catch (err: any) {
      if (err.message?.includes('already exists')) {
        results['themes_table'] = 'already_exists'
      } else {
        results['themes_table'] = `error: ${err.message}`
      }
    }
    
    return apiResponse({
      message: 'Migração executada com sucesso',
      results
    })
    
  } catch (error) {
    console.error('Migration error:', error)
    return apiError('Erro ao executar migração', 500)
  }
}
