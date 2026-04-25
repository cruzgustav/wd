import { getAllThemes, getThemeBySlug } from '@/lib/themes'
import { db } from '@/lib/db'
import { getUserFromRequest, apiResponse, apiError, unauthorizedError } from '@/lib/auth'
import { z } from 'zod'

const hexColor = z.string().regex(/^#[0-9A-Fa-f]{6}$/)

const createThemeSchema = z.object({
  name: z.string().min(2, 'Nome deve ter pelo menos 2 caracteres').max(100),
  slug: z.string().min(2).max(100).regex(/^[a-z0-9-]+$/, 'Slug deve conter apenas letras minúsculas, números e hífens'),
  description: z.string().max(500).optional(),
  thumbnail: z.string().url().optional(),
  category: z.enum(['modern', 'classic', 'minimal', 'bold', 'elegant', 'dark', 'tropical']).default('modern'),
  preset: z.object({
    primaryColor: hexColor,
    secondaryColor: hexColor,
    accentColor: hexColor,
    backgroundColor: hexColor,
    textColor: hexColor,
    surfaceColor: hexColor,
    borderColor: hexColor,
    successColor: hexColor,
    warningColor: hexColor,
    errorColor: hexColor,
    headingFont: z.string().max(100),
    bodyFont: z.string().max(100),
    baseFontSize: z.string().max(10),
    headingWeight: z.string().max(10),
    layoutStyle: z.enum(['modern', 'classic', 'minimal', 'bold', 'elegant']),
    productCardStyle: z.enum(['card', 'list', 'compact', 'elevated']),
    borderRadius: z.string().max(10),
    spacing: z.enum(['compact', 'normal', 'spacious']),
    containerWidth: z.string().max(10),
    bannerOverlay: z.boolean(),
    headerStyle: z.enum(['standard', 'centered', 'minimal']),
    headerSticky: z.boolean(),
    footerStyle: z.enum(['standard', 'minimal', 'expanded']),
    showProductBadge: z.boolean(),
    showQuickAdd: z.boolean(),
    imageAspectRatio: z.enum(['1/1', '4/3', '3/4', '16/9']),
  }),
})

// GET /api/themes — List all available themes (hardcoded + DB)
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const slug = searchParams.get('slug')
    const source = searchParams.get('source') // 'builtin', 'db', or omitted for all
    
    // Get single theme by slug
    if (slug) {
      // Check hardcoded themes first
      const builtinTheme = getThemeBySlug(slug)
      if (builtinTheme && (!source || source === 'builtin')) {
        return apiResponse({ theme: builtinTheme, source: 'builtin' })
      }
      
      // Then check DB themes
      const dbTheme = await db.theme.findFirst({
        where: { slug, isActive: true }
      })
      if (dbTheme && (!source || source === 'db')) {
        return apiResponse({
          theme: {
            ...dbTheme,
            preset: JSON.parse(dbTheme.preset),
          },
          source: 'db'
        })
      }
      
      return apiError('Tema não encontrado', 404)
    }
    
    // Get all themes
    let builtinThemes = getAllThemes()
    let dbThemes = await db.theme.findMany({
      where: { isActive: true },
      orderBy: { createdAt: 'desc' }
    })
    
    // Filter by source if specified
    if (source === 'builtin') {
      dbThemes = []
    } else if (source === 'db') {
      builtinThemes = []
    }
    
    // Parse DB theme presets
    const parsedDbThemes = dbThemes.map(t => ({
      ...t,
      preset: JSON.parse(t.preset),
    }))
    
    return apiResponse({
      themes: [...builtinThemes, ...parsedDbThemes],
      total: builtinThemes.length + parsedDbThemes.length,
    })
    
  } catch (error) {
    console.error('Get themes error:', error)
    return apiError('Erro ao buscar temas', 500)
  }
}

// POST /api/themes — Create a new custom theme (admin only)
export async function POST(request: Request) {
  try {
    const user = await getUserFromRequest(request as any)
    
    if (!user) {
      return unauthorizedError()
    }
    
    // Only ADMIN and SUPER_ADMIN can create themes
    if (user.role !== 'ADMIN' && user.role !== 'SUPER_ADMIN') {
      return apiError('Apenas administradores podem criar temas', 403)
    }
    
    const body = await request.json()
    const validatedData = createThemeSchema.parse(body)
    
    // Check if slug already exists
    const existingBuiltin = getThemeBySlug(validatedData.slug)
    if (existingBuiltin) {
      return apiError('Slug já existe nos temas do sistema', 409)
    }
    
    const existingDb = await db.theme.findFirst({
      where: { slug: validatedData.slug }
    })
    if (existingDb) {
      return apiError('Slug já existe', 409)
    }
    
    const theme = await db.theme.create({
      data: {
        name: validatedData.name,
        slug: validatedData.slug,
        description: validatedData.description,
        thumbnail: validatedData.thumbnail,
        category: validatedData.category,
        isBuiltIn: false,
        isActive: true,
        preset: JSON.stringify(validatedData.preset),
      }
    })
    
    return apiResponse({
      message: 'Tema criado com sucesso',
      theme: {
        ...theme,
        preset: JSON.parse(theme.preset),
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
    
    console.error('Create theme error:', error)
    return apiError('Erro ao criar tema', 500)
  }
}

// DELETE /api/themes — Delete a custom theme (admin only, built-in themes cannot be deleted)
export async function DELETE(request: Request) {
  try {
    const user = await getUserFromRequest(request as any)
    
    if (!user) {
      return unauthorizedError()
    }
    
    if (user.role !== 'ADMIN' && user.role !== 'SUPER_ADMIN') {
      return apiError('Apenas administradores podem excluir temas', 403)
    }
    
    const { searchParams } = new URL(request.url)
    const slug = searchParams.get('slug')
    
    if (!slug) {
      return apiError('Slug do tema é obrigatório', 400)
    }
    
    // Cannot delete built-in themes
    const builtinTheme = getThemeBySlug(slug)
    if (builtinTheme) {
      return apiError('Temas do sistema não podem ser excluídos', 403)
    }
    
    const theme = await db.theme.findFirst({
      where: { slug }
    })
    
    if (!theme) {
      return apiError('Tema não encontrado', 404)
    }
    
    if (theme.isBuiltIn) {
      return apiError('Temas do sistema não podem ser excluídos', 403)
    }
    
    await db.theme.delete({
      where: { id: theme.id }
    })
    
    return apiResponse({
      message: 'Tema excluído com sucesso'
    })
    
  } catch (error) {
    console.error('Delete theme error:', error)
    return apiError('Erro ao excluir tema', 500)
  }
}
