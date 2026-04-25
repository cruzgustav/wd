import { db } from '@/lib/db'
import { getUserFromRequest, apiResponse, apiError, unauthorizedError } from '@/lib/auth'
import { getBlockDefinitionByType, mergeBlockProps } from '@/lib/blocks'
import { z } from 'zod'

// ── Safe JSON parse with control-character sanitization ──────────────────
function safeJsonParse(str: string): any {
  try {
    return JSON.parse(str)
  } catch {
    // Sanitize control characters (newlines, tabs, etc.) inside string values
    const sanitized = str.replace(/[\x00-\x1f]/g, (ch) => {
      const code = ch.charCodeAt(0)
      if (code === 0x0a) return '\\n'  // newline
      if (code === 0x0d) return '\\r'  // carriage return
      if (code === 0x09) return '\\t'  // tab
      return '\\u' + ('0000' + code.toString(16)).slice(-4)
    })
    return JSON.parse(sanitized)
  }
}

// ── Safely get variations array from block definition ──────────────────
function safeGetVariations(blockDef: any): any[] {
  if (!blockDef) return []
  if (Array.isArray(blockDef.variations)) return blockDef.variations
  if (typeof blockDef.variations === 'string') {
    try { return JSON.parse(blockDef.variations) } catch { return [] }
  }
  return []
}

// ── Safe request body parser (sanitizes control characters) ────────────
async function safeRequestJson(request: Request): Promise<any> {
  try {
    return await request.json()
  } catch {
    // If standard parsing fails, try sanitizing the raw body
    const text = await request.text()
    const sanitized = text.replace(/[\x00-\x1f]/g, (ch) => {
      const code = ch.charCodeAt(0)
      if (code === 0x0a) return '\\n'
      if (code === 0x0d) return '\\r'
      if (code === 0x09) return '\\t'
      return '\\u' + ('0000' + code.toString(16)).slice(-4)
    })
    return JSON.parse(sanitized)
  }
}

/**
 * GET /api/page-sections
 * 
 * List all page sections for the authenticated user's store.
 * Query params:
 *   - page: Filter by page (home, product, collection, checkout, custom)
 *   - pageSlug: Filter by custom page slug
 *   - includeInactive: Include inactive sections (default: false)
 *   - resolve: 'true' to merge with block defaults and variation props
 */
export async function GET(request: Request) {
  try {
    const user = await getUserFromRequest(request as any)
    if (!user) return unauthorizedError()

    const store = await db.store.findUnique({
      where: { userId: user.id }
    })
    if (!store) return apiError('Loja não encontrada', 404)

    const { searchParams } = new URL(request.url)
    const page = searchParams.get('page')
    const pageSlug = searchParams.get('pageSlug')
    const includeInactive = searchParams.get('includeInactive') === 'true'
    const resolve = searchParams.get('resolve') === 'true'

    const where: Record<string, any> = { storeId: store.id }
    if (page) where.page = page
    if (pageSlug) where.pageSlug = pageSlug
    if (!includeInactive) where.isActive = true

    const sections = await db.pageSection.findMany({
      where,
      orderBy: { position: 'asc' }
    })

    // If resolve=true, merge with block definition defaults and variation props
    let resolvedSections = sections
    if (resolve) {
      resolvedSections = await Promise.all(sections.map(async (section) => {
        let blockDef = getBlockDefinitionByType(section.blockType as string)

        // If not found in built-in definitions, check DB block definitions
        if (!blockDef) {
          const dbBlockDef = await db.blockDefinition.findFirst({
            where: { type: section.blockType as string, isActive: true }
          })
          if (dbBlockDef) {
            blockDef = {
              type: dbBlockDef.type,
              name: dbBlockDef.name,
              description: dbBlockDef.description || '',
              category: (dbBlockDef.category as any) || 'custom',
              icon: dbBlockDef.icon || 'Box',
              defaultProps: safeJsonParse(dbBlockDef.defaultProps as string),
              variations: dbBlockDef.variations ? safeJsonParse(dbBlockDef.variations as string) : [],
              configSchema: dbBlockDef.configSchema ? safeJsonParse(dbBlockDef.configSchema as string) : [],
            }
          }
        }

        if (!blockDef) return { ...section, resolvedProps: safeJsonParse(section.props as string) }

        const sectionProps = safeJsonParse(section.props as string)
        const variations = safeGetVariations(blockDef)
        const variationProps = section.variation
          ? (variations.find((v: any) => v.id === section.variation)?.props || {})
          : {}

        const resolvedProps = mergeBlockProps(blockDef.defaultProps, variationProps, sectionProps)

        return {
          ...section,
          resolvedProps,
          blockDefinition: {
            name: blockDef.name,
            description: blockDef.description,
            category: blockDef.category,
            icon: blockDef.icon,
            variations: blockDef.variations,
            configSchema: blockDef.configSchema,
          }
        }
      }))
    }

    return apiResponse({
      sections: resolvedSections,
      total: resolvedSections.length,
    })

  } catch (error) {
    console.error('Get page sections error:', error)
    return apiError('Erro ao buscar seções da página', 500)
  }
}

/**
 * POST /api/page-sections
 * 
 * Add a new block section to the store's page.
 */
export async function POST(request: Request) {
  try {
    const user = await getUserFromRequest(request as any)
    if (!user) return unauthorizedError()

    const store = await db.store.findUnique({
      where: { userId: user.id }
    })
    if (!store) return apiError('Loja não encontrada', 404)

    const body = await safeRequestJson(request)

    const schema = z.object({
      blockType: z.string().min(1, 'Tipo do bloco é obrigatório'),
      variation: z.string().optional(),
      props: z.record(z.string(), z.unknown()).default({}),
      position: z.number().int().min(0).optional(),
      isActive: z.boolean().default(true),
      page: z.enum(['home', 'product', 'collection', 'checkout', 'custom']).default('home'),
      pageSlug: z.string().optional(),
      parentId: z.string().optional(),
      width: z.enum(['full', 'half', 'third', 'quarter']).default('full'),
      mobileHidden: z.boolean().default(false),
    })

    const validated = schema.parse(body)

    // Verify block type exists
    const blockDef = getBlockDefinitionByType(validated.blockType)
    const dbBlockDef = !blockDef ? await db.blockDefinition.findFirst({
      where: { type: validated.blockType, isActive: true }
    }) : null

    if (!blockDef && !dbBlockDef) {
      return apiError('Tipo de bloco não encontrado', 400)
    }

    // Verify variation exists if provided
    if (validated.variation) {
      const allVariations = safeGetVariations(blockDef) || (dbBlockDef?.variations ? safeJsonParse(dbBlockDef.variations as string) : [])
      const variationExists = Array.isArray(allVariations) && allVariations.some((v: any) => v.id === validated.variation)
      if (!variationExists) {
        return apiError('Variação não encontrada', 400)
      }
    }

    // Auto-assign position if not provided (append to end)
    let position = validated.position
    if (position === undefined) {
      const lastSection = await db.pageSection.findFirst({
        where: { storeId: store.id, page: validated.page, parentId: validated.parentId || null },
        orderBy: { position: 'desc' }
      })
      position = (lastSection?.position ?? -1) + 1
    } else {
      // Shift existing sections down to make room
      await db.pageSection.updateMany({
        where: {
          storeId: store.id,
          page: validated.page,
          parentId: validated.parentId || null,
          position: { gte: position }
        },
        data: { position: { increment: 1 } }
      })
    }

    const section = await db.pageSection.create({
      data: {
        storeId: store.id,
        blockType: validated.blockType,
        variation: validated.variation || null,
        props: JSON.stringify(validated.props),
        position,
        isActive: validated.isActive,
        page: validated.page,
        pageSlug: validated.pageSlug || null,
        parentId: validated.parentId || null,
        width: validated.width,
        mobileHidden: validated.mobileHidden,
      }
    })

    return apiResponse({
      message: 'Seção adicionada com sucesso',
      section
    }, 201)

  } catch (error) {
    if (error instanceof z.ZodError) {
      const errors: Record<string, string[]> = {}
      error.errors.forEach(err => {
        const field = err.path.join('.')
        if (!errors[field]) errors[field] = []
        errors[field].push(err.message)
      })
      return apiError('Dados inválidos', 400, errors)
    }

    console.error('Create page section error:', error)
    return apiError('Erro ao adicionar seção', 500)
  }
}

/**
 * PUT /api/page-sections?id=xxx
 * 
 * Update a page section (props, position, variation, active status, etc.)
 * Also supports batch reorder: PUT /api/page-sections with { reorder: [{id, position}] }
 */
export async function PUT(request: Request) {
  try {
    const user = await getUserFromRequest(request as any)
    if (!user) return unauthorizedError()

    const store = await db.store.findUnique({
      where: { userId: user.id }
    })
    if (!store) return apiError('Loja não encontrada', 404)

    const body = await safeRequestJson(request)

    // ── Batch reorder ──
    if (body.reorder && Array.isArray(body.reorder)) {
      const reorderSchema = z.array(z.object({
        id: z.string(),
        position: z.number().int().min(0),
      }))
      const validated = reorderSchema.parse(body.reorder)

      // Verify all sections belong to this store
      const sectionIds = validated.map(r => r.id)
      const sections = await db.pageSection.findMany({
        where: { id: { in: sectionIds } }
      })
      const storeSectionIds = new Set(sections.filter(s => s.storeId === store.id).map(s => s.id))

      for (const item of validated) {
        if (!storeSectionIds.has(item.id)) {
          return apiError(`Seção ${item.id} não pertence a esta loja`, 403)
        }
      }

      // Update positions
      for (const item of validated) {
        await db.pageSection.update({
          where: { id: item.id },
          data: { position: item.position }
        })
      }

      return apiResponse({ message: 'Ordem atualizada com sucesso' })
    }

    // ── Single section update ──
    const { searchParams } = new URL(request.url)
    const sectionId = searchParams.get('id')
    if (!sectionId) return apiError('ID da seção é obrigatório', 400)

    // Verify section belongs to store
    const section = await db.pageSection.findFirst({
      where: { id: sectionId }
    })
    if (!section) return apiError('Seção não encontrada', 404)
    if (section.storeId !== store.id) return apiError('Seção não pertence a esta loja', 403)

    const schema = z.object({
      blockType: z.string().optional(),
      variation: z.string().nullable().optional(),
      props: z.record(z.string(), z.unknown()).optional(),
      position: z.number().int().min(0).optional(),
      isActive: z.boolean().optional(),
      page: z.enum(['home', 'product', 'collection', 'checkout', 'custom']).optional(),
      pageSlug: z.string().nullable().optional(),
      parentId: z.string().nullable().optional(),
      width: z.enum(['full', 'half', 'third', 'quarter']).optional(),
      mobileHidden: z.boolean().optional(),
    })

    const validated = schema.parse(body)

    const updateData: Record<string, any> = { ...validated }
    if (validated.props !== undefined) {
      updateData.props = JSON.stringify(validated.props)
    }

    const updatedSection = await db.pageSection.update({
      where: { id: sectionId },
      data: updateData
    })

    return apiResponse({
      message: 'Seção atualizada com sucesso',
      section: updatedSection
    })

  } catch (error) {
    if (error instanceof z.ZodError) {
      const errors: Record<string, string[]> = {}
      error.errors.forEach(err => {
        const field = err.path.join('.')
        if (!errors[field]) errors[field] = []
        errors[field].push(err.message)
      })
      return apiError('Dados inválidos', 400, errors)
    }

    console.error('Update page section error:', error)
    return apiError('Erro ao atualizar seção', 500)
  }
}

/**
 * DELETE /api/page-sections?id=xxx
 * 
 * Delete a page section.
 */
export async function DELETE(request: Request) {
  try {
    const user = await getUserFromRequest(request as any)
    if (!user) return unauthorizedError()

    const store = await db.store.findUnique({
      where: { userId: user.id }
    })
    if (!store) return apiError('Loja não encontrada', 404)

    const { searchParams } = new URL(request.url)
    const sectionId = searchParams.get('id')
    if (!sectionId) return apiError('ID da seção é obrigatório', 400)

    const section = await db.pageSection.findFirst({
      where: { id: sectionId }
    })
    if (!section) return apiError('Seção não encontrada', 404)
    if (section.storeId !== store.id) return apiError('Seção não pertence a esta loja', 403)

    // Delete child sections (nested blocks) first
    await db.pageSection.deleteMany({
      where: { parentId: sectionId }
    })

    await db.pageSection.delete({
      where: { id: sectionId }
    })

    // Re-index positions after deletion
    const remainingSections = await db.pageSection.findMany({
      where: { storeId: store.id, page: section.page, parentId: section.parentId || null },
      orderBy: { position: 'asc' }
    })

    for (let i = 0; i < remainingSections.length; i++) {
      if (remainingSections[i].position !== i) {
        await db.pageSection.update({
          where: { id: remainingSections[i].id },
          data: { position: i }
        })
      }
    }

    return apiResponse({ message: 'Seção excluída com sucesso' })

  } catch (error) {
    console.error('Delete page section error:', error)
    return apiError('Erro ao excluir seção', 500)
  }
}
