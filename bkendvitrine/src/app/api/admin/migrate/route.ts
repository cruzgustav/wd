import { db } from '@/lib/db'
import { getUserFromRequest, apiResponse, apiError, unauthorizedError } from '@/lib/auth'
import { SYSTEM_BLOCK_DEFINITIONS, SYSTEM_PAGE_TEMPLATES } from '@/lib/blocks'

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

    // ── 4. Create block_definitions table ──
    try {
      await db.$queryRaw.unsafe(`
        CREATE TABLE IF NOT EXISTS block_definitions (
          "id" TEXT PRIMARY KEY,
          "type" TEXT UNIQUE NOT NULL,
          "name" TEXT NOT NULL,
          "description" TEXT,
          "category" TEXT DEFAULT 'content',
          "icon" TEXT,
          "defaultProps" TEXT NOT NULL,
          "variations" TEXT,
          "configSchema" TEXT,
          "isBuiltIn" BOOLEAN DEFAULT false,
          "isActive" BOOLEAN DEFAULT true,
          "createdAt" TIMESTAMP DEFAULT NOW(),
          "updatedAt" TIMESTAMP DEFAULT NOW()
        )
      `)
      results['block_definitions_table'] = 'created'

      // Seed system block definitions
      let seeded = 0
      for (const block of SYSTEM_BLOCK_DEFINITIONS) {
        try {
          const existing = await db.blockDefinition.findFirst({ where: { type: block.type } })
          if (!existing) {
            await db.blockDefinition.create({
              data: {
                type: block.type,
                name: block.name,
                description: block.description,
                category: block.category,
                icon: block.icon,
                defaultProps: JSON.stringify(block.defaultProps),
                variations: JSON.stringify(block.variations),
                configSchema: JSON.stringify(block.configSchema),
                isBuiltIn: true,
                isActive: true,
              }
            })
            seeded++
          }
        } catch {
          // Skip if already exists
        }
      }
      results['block_definitions_seed'] = `${seeded} blocks seeded`
    } catch (err: any) {
      if (err.message?.includes('already exists')) {
        results['block_definitions_table'] = 'already_exists'
        // Still try to seed
        let seeded = 0
        for (const block of SYSTEM_BLOCK_DEFINITIONS) {
          try {
            const existing = await db.blockDefinition.findFirst({ where: { type: block.type } })
            if (!existing) {
              await db.blockDefinition.create({
                data: {
                  type: block.type,
                  name: block.name,
                  description: block.description,
                  category: block.category,
                  icon: block.icon,
                  defaultProps: JSON.stringify(block.defaultProps),
                  variations: JSON.stringify(block.variations),
                  configSchema: JSON.stringify(block.configSchema),
                  isBuiltIn: true,
                  isActive: true,
                }
              })
              seeded++
            }
          } catch {
            // Skip
          }
        }
        results['block_definitions_seed'] = `${seeded} blocks seeded`
      } else {
        results['block_definitions_table'] = `error: ${err.message}`
      }
    }

    // ── 5. Create page_sections table ──
    try {
      await db.$queryRaw.unsafe(`
        CREATE TABLE IF NOT EXISTS page_sections (
          "id" TEXT PRIMARY KEY,
          "storeId" TEXT NOT NULL REFERENCES stores("id") ON DELETE CASCADE,
          "blockType" TEXT NOT NULL,
          "variation" TEXT,
          "props" TEXT NOT NULL DEFAULT '{}',
          "position" INT DEFAULT 0,
          "isActive" BOOLEAN DEFAULT true,
          "page" TEXT DEFAULT 'home',
          "pageSlug" TEXT,
          "parentId" TEXT REFERENCES page_sections("id") ON DELETE CASCADE,
          "width" TEXT DEFAULT 'full',
          "mobileHidden" BOOLEAN DEFAULT false,
          "createdAt" TIMESTAMP DEFAULT NOW(),
          "updatedAt" TIMESTAMP DEFAULT NOW()
        )
      `)
      results['page_sections_table'] = 'created'

      // Create indexes for faster queries
      try {
        await db.$queryRaw.unsafe(`CREATE INDEX IF NOT EXISTS idx_page_sections_store_page ON page_sections("storeId", "page", "position")`)
        await db.$queryRaw.unsafe(`CREATE INDEX IF NOT EXISTS idx_page_sections_store_page_parent ON page_sections("storeId", "page", "parentId")`)
        results['page_sections_indexes'] = 'created'
      } catch (err: any) {
        results['page_sections_indexes'] = `error: ${err.message}`
      }
    } catch (err: any) {
      if (err.message?.includes('already exists')) {
        results['page_sections_table'] = 'already_exists'
        // Try adding the parentId FK column if it doesn't exist (migration for older schemas)
        try {
          await db.$queryRaw.unsafe(`ALTER TABLE page_sections ADD COLUMN IF NOT EXISTS "parentId" TEXT REFERENCES page_sections("id") ON DELETE CASCADE`)
          results['page_sections_parentId'] = 'added'
        } catch (colErr: any) {
          if (colErr.message?.includes('already exists')) {
            results['page_sections_parentId'] = 'already_exists'
          } else {
            results['page_sections_parentId'] = `error: ${colErr.message}`
          }
        }
        // Try adding indexes
        try {
          await db.$queryRaw.unsafe(`CREATE INDEX IF NOT EXISTS idx_page_sections_store_page ON page_sections("storeId", "page", "position")`)
          await db.$queryRaw.unsafe(`CREATE INDEX IF NOT EXISTS idx_page_sections_store_page_parent ON page_sections("storeId", "page", "parentId")`)
          results['page_sections_indexes'] = 'created'
        } catch (idxErr: any) {
          results['page_sections_indexes'] = `error: ${idxErr.message}`
        }
      } else {
        results['page_sections_table'] = `error: ${err.message}`
      }
    }

    // ── 6. Create page_templates table ──
    try {
      await db.$queryRaw.unsafe(`
        CREATE TABLE IF NOT EXISTS page_templates (
          "id" TEXT PRIMARY KEY,
          "name" TEXT NOT NULL,
          "slug" TEXT UNIQUE NOT NULL,
          "description" TEXT,
          "thumbnail" TEXT,
          "category" TEXT DEFAULT 'ecommerce',
          "sections" TEXT NOT NULL,
          "isBuiltIn" BOOLEAN DEFAULT false,
          "isActive" BOOLEAN DEFAULT true,
          "createdAt" TIMESTAMP DEFAULT NOW(),
          "updatedAt" TIMESTAMP DEFAULT NOW()
        )
      `)
      results['page_templates_table'] = 'created'

      // Seed system page templates
      let seeded = 0
      for (const tmpl of SYSTEM_PAGE_TEMPLATES) {
        try {
          const existing = await db.pageTemplate.findFirst({ where: { slug: tmpl.slug } })
          if (!existing) {
            await db.pageTemplate.create({
              data: {
                name: tmpl.name,
                slug: tmpl.slug,
                description: tmpl.description,
                thumbnail: tmpl.thumbnail || null,
                category: tmpl.category,
                sections: JSON.stringify(tmpl.sections),
                isBuiltIn: true,
                isActive: true,
              }
            })
            seeded++
          }
        } catch {
          // Skip
        }
      }
      results['page_templates_seed'] = `${seeded} templates seeded`
    } catch (err: any) {
      if (err.message?.includes('already exists')) {
        results['page_templates_table'] = 'already_exists'
        let seeded = 0
        for (const tmpl of SYSTEM_PAGE_TEMPLATES) {
          try {
            const existing = await db.pageTemplate.findFirst({ where: { slug: tmpl.slug } })
            if (!existing) {
              await db.pageTemplate.create({
                data: {
                  name: tmpl.name,
                  slug: tmpl.slug,
                  description: tmpl.description,
                  thumbnail: tmpl.thumbnail || null,
                  category: tmpl.category,
                  sections: JSON.stringify(tmpl.sections),
                  isBuiltIn: true,
                  isActive: true,
                }
              })
              seeded++
            }
          } catch {
            // Skip
          }
        }
        results['page_templates_seed'] = `${seeded} templates seeded`
      } else {
        results['page_templates_table'] = `error: ${err.message}`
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
