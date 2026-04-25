import { db } from '@/lib/db'
import { getUserFromRequest, apiResponse, apiError, unauthorizedError } from '@/lib/auth'
import { SYSTEM_PAGE_TEMPLATES } from '@/lib/blocks'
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
 * GET /api/page-templates
 * 
 * List all available page templates (system + DB).
 * Query params:
 *   - slug: Get a specific template by slug
 *   - category: Filter by category
 *   - source: 'builtin', 'db', or omitted for all
 */
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const slug = searchParams.get('slug')
    const category = searchParams.get('category')
    const source = searchParams.get('source')

    // Get single template by slug
    if (slug) {
      const builtin = SYSTEM_PAGE_TEMPLATES.find(t => t.slug === slug)
      if (builtin && (!source || source === 'builtin')) {
        return apiResponse({ template: builtin, source: 'builtin' })
      }

      const dbTemplate = await db.pageTemplate.findFirst({
        where: { slug, isActive: true }
      })
      if (dbTemplate && (!source || source === 'db')) {
        return apiResponse({
          template: {
            ...dbTemplate,
            sections: safeJsonParse(dbTemplate.sections as string),
          },
          source: 'db'
        })
      }

      return apiError('Template não encontrado', 404)
    }

    // Get all templates
    let builtinTemplates = category
      ? SYSTEM_PAGE_TEMPLATES.filter(t => t.category === category)
      : SYSTEM_PAGE_TEMPLATES

    let dbTemplates = await db.pageTemplate.findMany({
      where: {
        isActive: true,
        ...(category ? { category } : {})
      },
      orderBy: { createdAt: 'desc' }
    })

    if (source === 'builtin') {
      dbTemplates = []
    } else if (source === 'db') {
      builtinTemplates = []
    }

    const parsedDbTemplates = dbTemplates.map(t => ({
      ...t,
      sections: safeJsonParse(t.sections as string),
    }))

    return apiResponse({
      templates: [...builtinTemplates, ...parsedDbTemplates],
      total: builtinTemplates.length + parsedDbTemplates.length,
      categories: ['ecommerce', 'landing', 'portfolio', 'custom'],
    })

  } catch (error) {
    console.error('Get page templates error:', error)
    return apiError('Erro ao buscar templates', 500)
  }
}

/**
 * POST /api/page-templates
 * 
 * Apply a template to the store (creates page sections from template).
 * Or create a new custom template.
 * 
 * Body options:
 *   - applyTemplate: slug of template to apply
 *   - page: target page (default: 'home')
 *   - replaceExisting: delete existing sections before applying (default: false)
 * 
 * Or to create a template:
 *   - name, slug, description, category, sections
 */
export async function POST(request: Request) {
  try {
    const user = await getUserFromRequest(request as any)
    if (!user) return unauthorizedError()

    const store = await db.store.findUnique({
      where: { userId: user.id }
    })
    if (!store) return apiError('Loja não encontrada', 404)

    const body = await request.json()

    // ── Apply a template ──
    if (body.applyTemplate) {
      const templateSlug = body.applyTemplate as string
      const targetPage = body.page || 'home'
      const replaceExisting = body.replaceExisting ?? false

      // Find template (builtin or DB)
      let templateSections: Array<{
        blockType: string
        variation?: string
        props?: Record<string, any>
        position: number
        page: string
        isActive?: boolean
      }> | null = null

      const builtin = SYSTEM_PAGE_TEMPLATES.find(t => t.slug === templateSlug)
      if (builtin) {
        templateSections = builtin.sections
      } else {
        const dbTemplate = await db.pageTemplate.findFirst({
          where: { slug: templateSlug, isActive: true }
        })
        if (dbTemplate) {
          templateSections = safeJsonParse(dbTemplate.sections as string)
        }
      }

      if (!templateSections) {
        return apiError('Template não encontrado', 404)
      }

      // Delete existing sections if requested
      if (replaceExisting) {
        await db.pageSection.deleteMany({
          where: { storeId: store.id, page: targetPage }
        })
      }

      // Get current max position for the target page
      const lastSection = await db.pageSection.findFirst({
        where: { storeId: store.id, page: targetPage },
        orderBy: { position: 'desc' }
      })
      let basePosition = replaceExisting ? 0 : (lastSection?.position ?? -1) + 1

      // Create sections from template
      const createdSections = []
      for (const tmplSection of templateSections) {
        const section = await db.pageSection.create({
          data: {
            storeId: store.id,
            blockType: tmplSection.blockType,
            variation: tmplSection.variation || null,
            props: JSON.stringify(tmplSection.props || {}),
            position: basePosition + tmplSection.position,
            isActive: tmplSection.isActive ?? true,
            page: targetPage,
            width: 'full',
            mobileHidden: false,
          }
        })
        createdSections.push(section)
      }

      return apiResponse({
        message: 'Template aplicado com sucesso',
        sectionsCreated: createdSections.length,
        sections: createdSections,
      })
    }

    // ── Create a new custom template ──
    const schema = z.object({
      name: z.string().min(2).max(200),
      slug: z.string().min(2).max(100).regex(/^[a-z0-9-]+$/),
      description: z.string().max(500).optional(),
      thumbnail: z.string().url().optional(),
      category: z.enum(['ecommerce', 'landing', 'portfolio', 'custom']).default('custom'),
      sections: z.array(z.object({
        blockType: z.string(),
        variation: z.string().optional(),
        props: z.record(z.string(), z.unknown()).optional(),
        position: z.number().int(),
        page: z.string(),
        isActive: z.boolean().optional(),
      })),
    })

    const validated = schema.parse(body)

    // Check slug uniqueness
    const builtinExists = SYSTEM_PAGE_TEMPLATES.some(t => t.slug === validated.slug)
    if (builtinExists) {
      return apiError('Slug já existe nos templates do sistema', 409)
    }

    const existingDb = await db.pageTemplate.findFirst({
      where: { slug: validated.slug }
    })
    if (existingDb) {
      return apiError('Slug já existe', 409)
    }

    // Save current store sections as template
    const template = await db.pageTemplate.create({
      data: {
        name: validated.name,
        slug: validated.slug,
        description: validated.description,
        thumbnail: validated.thumbnail,
        category: validated.category,
        sections: JSON.stringify(validated.sections),
        isBuiltIn: false,
        isActive: true,
      }
    })

    return apiResponse({
      message: 'Template criado com sucesso',
      template: {
        ...template,
        sections: safeJsonParse(template.sections as string),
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

    console.error('Page template POST error:', error)
    return apiError('Erro ao processar template', 500)
  }
}

/**
 * DELETE /api/page-templates?slug=xxx
 * 
 * Delete a custom page template (admin only).
 */
export async function DELETE(request: Request) {
  try {
    const user = await getUserFromRequest(request as any)
    if (!user) return unauthorizedError()

    if (user.role !== 'ADMIN' && user.role !== 'SUPER_ADMIN') {
      return apiError('Apenas administradores podem excluir templates', 403)
    }

    const { searchParams } = new URL(request.url)
    const slug = searchParams.get('slug')
    if (!slug) return apiError('Slug do template é obrigatório', 400)

    // Cannot delete built-in templates
    const builtin = SYSTEM_PAGE_TEMPLATES.some(t => t.slug === slug)
    if (builtin) {
      return apiError('Templates do sistema não podem ser excluídos', 403)
    }

    const template = await db.pageTemplate.findFirst({
      where: { slug }
    })
    if (!template) return apiError('Template não encontrado', 404)

    if (template.isBuiltIn) {
      return apiError('Templates do sistema não podem ser excluídos', 403)
    }

    await db.pageTemplate.delete({
      where: { id: template.id }
    })

    return apiResponse({ message: 'Template excluído com sucesso' })

  } catch (error) {
    console.error('Delete page template error:', error)
    return apiError('Erro ao excluir template', 500)
  }
}
