import { db } from '@/lib/db'
import { getUserFromRequest, apiResponse, apiError, unauthorizedError } from '@/lib/auth'
import { getAllBlockDefinitions, getBlockDefinitionByType, SYSTEM_BLOCK_DEFINITIONS } from '@/lib/blocks'
import { z } from 'zod'

// ── Safe JSON parse with control-character sanitization ──────────────────
function safeJsonParse(str: string): any {
  try {
    return JSON.parse(str)
  } catch {
    const sanitized = str.replace(/[\x00-\x1f]/g, (ch) => {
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
 * GET /api/block-definitions
 * 
 * List all available block definitions (system + DB).
 * Query params:
 *   - category: Filter by category (header, content, products, social-proof, footer, layout, custom)
 *   - type: Get a specific block definition by type
 *   - source: 'builtin', 'db', or omitted for all
 */
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const category = searchParams.get('category')
    const type = searchParams.get('type')
    const source = searchParams.get('source') // 'builtin', 'db', or omitted for all

    // Get single block by type
    if (type) {
      // Check built-in first
      const builtin = getBlockDefinitionByType(type)
      if (builtin && (!source || source === 'builtin')) {
        return apiResponse({ block: builtin, source: 'builtin' })
      }

      // Then check DB
      const dbBlock = await db.blockDefinition.findFirst({
        where: { type, isActive: true }
      })
      if (dbBlock && (!source || source === 'db')) {
        return apiResponse({
          block: {
            ...dbBlock,
            defaultProps: safeJsonParse(dbBlock.defaultProps as string),
            variations: dbBlock.variations ? safeJsonParse(dbBlock.variations as string) : [],
            configSchema: dbBlock.configSchema ? safeJsonParse(dbBlock.configSchema as string) : [],
          },
          source: 'db'
        })
      }

      return apiError('Bloco não encontrado', 404)
    }

    // Get all blocks
    let builtinBlocks = category
      ? getAllBlockDefinitions().filter(b => b.category === category)
      : getAllBlockDefinitions()

    let dbBlocks = await db.blockDefinition.findMany({
      where: {
        isActive: true,
        ...(category ? { category } : {})
      },
      orderBy: { name: 'asc' }
    })

    // Filter by source
    if (source === 'builtin') {
      dbBlocks = []
    } else if (source === 'db') {
      builtinBlocks = []
    }

    // Parse DB block JSON fields
    const parsedDbBlocks = dbBlocks.map(b => ({
      ...b,
      defaultProps: safeJsonParse(b.defaultProps as string),
      variations: b.variations ? safeJsonParse(b.variations as string) : [],
      configSchema: b.configSchema ? safeJsonParse(b.configSchema as string) : [],
    }))

    return apiResponse({
      blocks: [...builtinBlocks, ...parsedDbBlocks],
      total: builtinBlocks.length + parsedDbBlocks.length,
      categories: ['header', 'content', 'products', 'social-proof', 'footer', 'layout', 'custom'],
    })

  } catch (error) {
    console.error('Get block definitions error:', error)
    return apiError('Erro ao buscar definições de blocos', 500)
  }
}

/**
 * POST /api/block-definitions
 * 
 * Create a custom block definition (admin only).
 */
export async function POST(request: Request) {
  try {
    const user = await getUserFromRequest(request as any)
    if (!user) return unauthorizedError()

    if (user.role !== 'ADMIN' && user.role !== 'SUPER_ADMIN') {
      return apiError('Apenas administradores podem criar blocos', 403)
    }

    const body = await request.json()

    const schema = z.object({
      type: z.string().min(2).max(100).regex(/^[a-z0-9-]+$/, 'Tipo deve conter apenas letras minúsculas, números e hífens'),
      name: z.string().min(2, 'Nome deve ter pelo menos 2 caracteres').max(100),
      description: z.string().max(500).optional(),
      category: z.enum(['header', 'content', 'products', 'social-proof', 'footer', 'layout', 'custom']).default('custom'),
      icon: z.string().max(50).optional(),
      defaultProps: z.record(z.string(), z.unknown()),
      variations: z.array(z.object({
        id: z.string(),
        name: z.string(),
        description: z.string(),
        props: z.record(z.string(), z.unknown()),
      })).optional(),
      configSchema: z.array(z.object({
        key: z.string(),
        label: z.string(),
        type: z.enum(['text', 'textarea', 'number', 'color', 'select', 'boolean', 'image', 'json', 'slider']),
        options: z.array(z.object({ label: z.string(), value: z.string() })).optional(),
        defaultValue: z.any().optional(),
        min: z.number().optional(),
        max: z.number().optional(),
        step: z.number().optional(),
        group: z.string().optional(),
      })).optional(),
    })

    const validated = schema.parse(body)

    // Check if type already exists
    const builtinBlock = getBlockDefinitionByType(validated.type)
    if (builtinBlock) {
      return apiError('Tipo já existe nos blocos do sistema', 409)
    }

    const existingDb = await db.blockDefinition.findFirst({
      where: { type: validated.type }
    })
    if (existingDb) {
      return apiError('Tipo já existe', 409)
    }

    const block = await db.blockDefinition.create({
      data: {
        type: validated.type,
        name: validated.name,
        description: validated.description,
        category: validated.category,
        icon: validated.icon,
        defaultProps: JSON.stringify(validated.defaultProps),
        variations: validated.variations ? JSON.stringify(validated.variations) : null,
        configSchema: validated.configSchema ? JSON.stringify(validated.configSchema) : null,
        isBuiltIn: false,
        isActive: true,
      }
    })

    return apiResponse({
      message: 'Bloco criado com sucesso',
      block: {
        ...block,
        defaultProps: safeJsonParse(block.defaultProps as string),
        variations: block.variations ? safeJsonParse(block.variations as string) : [],
        configSchema: block.configSchema ? safeJsonParse(block.configSchema as string) : [],
      }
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

    console.error('Create block definition error:', error)
    return apiError('Erro ao criar definição de bloco', 500)
  }
}

/**
 * DELETE /api/block-definitions?type=xxx
 * 
 * Delete a custom block definition (admin only, built-in blocks cannot be deleted).
 */
export async function DELETE(request: Request) {
  try {
    const user = await getUserFromRequest(request as any)
    if (!user) return unauthorizedError()

    if (user.role !== 'ADMIN' && user.role !== 'SUPER_ADMIN') {
      return apiError('Apenas administradores podem excluir blocos', 403)
    }

    const { searchParams } = new URL(request.url)
    const type = searchParams.get('type')

    if (!type) {
      return apiError('Tipo do bloco é obrigatório', 400)
    }

    // Cannot delete built-in blocks
    const builtin = getBlockDefinitionByType(type)
    if (builtin) {
      return apiError('Blocos do sistema não podem ser excluídos', 403)
    }

    const block = await db.blockDefinition.findFirst({
      where: { type }
    })

    if (!block) {
      return apiError('Bloco não encontrado', 404)
    }

    if (block.isBuiltIn) {
      return apiError('Blocos do sistema não podem ser excluídos', 403)
    }

    await db.blockDefinition.delete({
      where: { id: block.id }
    })

    return apiResponse({ message: 'Bloco excluído com sucesso' })

  } catch (error) {
    console.error('Delete block definition error:', error)
    return apiError('Erro ao excluir bloco', 500)
  }
}
