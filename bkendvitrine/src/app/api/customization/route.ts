import { db } from '@/lib/db'
import { getUserFromRequest, apiResponse, apiError, unauthorizedError } from '@/lib/auth'
import { getThemeBySlug, sanitizeCss, sanitizeJs, sanitizeHeadHtml } from '@/lib/themes'
import { z } from 'zod'

const hexColor = z.string().regex(/^#[0-9A-Fa-f]{6}$/)

const updateCustomizationSchema = z.object({
  themeId: z.string().optional(),
  // ─── Colors ───
  primaryColor: hexColor.optional(),
  secondaryColor: hexColor.optional(),
  accentColor: hexColor.optional(),
  backgroundColor: hexColor.optional(),
  textColor: hexColor.optional(),
  surfaceColor: hexColor.optional(),
  borderColor: hexColor.optional(),
  successColor: hexColor.optional(),
  warningColor: hexColor.optional(),
  errorColor: hexColor.optional(),
  // ─── Typography ───
  headingFont: z.string().max(100).optional(),
  bodyFont: z.string().max(100).optional(),
  baseFontSize: z.string().max(10).optional(),
  headingWeight: z.string().max(10).optional(),
  // ─── Layout & Spacing ───
  layoutStyle: z.enum(['modern', 'classic', 'minimal', 'bold', 'elegant']).optional(),
  productCardStyle: z.enum(['card', 'list', 'compact', 'elevated']).optional(),
  productsPerPage: z.number().int().min(6).max(48).optional(),
  borderRadius: z.string().max(10).optional(),
  spacing: z.enum(['compact', 'normal', 'spacious']).optional(),
  containerWidth: z.string().max(10).optional(),
  // ─── Banner ───
  showBanner: z.boolean().optional(),
  bannerTitle: z.string().max(200).optional(),
  bannerSubtitle: z.string().max(300).optional(),
  bannerHeight: z.enum(['auto', '200px', '300px', '400px']).optional(),
  bannerOverlay: z.boolean().optional(),
  // ─── Sections ───
  showFeatured: z.boolean().optional(),
  showNewArrivals: z.boolean().optional(),
  showCategories: z.boolean().optional(),
  showReviews: z.boolean().optional(),
  showSalesCount: z.boolean().optional(),
  // ─── Header & Footer ───
  headerStyle: z.enum(['standard', 'centered', 'minimal']).optional(),
  headerSticky: z.boolean().optional(),
  footerStyle: z.enum(['standard', 'minimal', 'expanded']).optional(),
  showSocialLinks: z.boolean().optional(),
  // ─── Product Card ───
  showProductBadge: z.boolean().optional(),
  showQuickAdd: z.boolean().optional(),
  showPriceOnHover: z.boolean().optional(),
  imageAspectRatio: z.enum(['1/1', '4/3', '3/4', '16/9']).optional(),
  // ─── Theme Model / Layout Preset ───
  themeModel: z.enum(['vitrine', 'catalog', 'landing', 'single-product', 'marketplace']).optional(),
  pageLayout: z.string().max(50000).optional(), // JSON string
  // ─── Branding ───
  customFavicon: z.string().url().nullable().optional(),
  customLogo: z.string().url().nullable().optional(),
  // ─── Custom Code ───
  customCss: z.string().max(50000).optional(),
  customJs: z.string().max(10000).optional(),
  headHtml: z.string().max(10000).optional(),
})

// Apply a system theme — copies theme preset values into the customization record
async function applyTheme(storeId: string, themeSlug: string, existingCust: any): Promise<any> {
  // First try to find in hardcoded themes
  let theme = getThemeBySlug(themeSlug)
  let preset: any = null

  if (theme) {
    preset = theme.preset
  } else {
    // Try to find in DB themes
    const dbTheme = await db.theme.findFirst({
      where: { slug: themeSlug, isActive: true }
    })
    if (!dbTheme) {
      throw new Error('Tema não encontrado')
    }
    try {
      preset = JSON.parse(dbTheme.preset)
    } catch {
      throw new Error('Preset do tema inválido')
    }
  }

  if (existingCust) {
    // Update existing customization with theme preset values
    return db.storeCustomization.update({
      where: { storeId },
      data: {
        themeId: themeSlug,
        primaryColor: preset.primaryColor,
        secondaryColor: preset.secondaryColor,
        accentColor: preset.accentColor,
        backgroundColor: preset.backgroundColor,
        textColor: preset.textColor,
        surfaceColor: preset.surfaceColor,
        borderColor: preset.borderColor,
        successColor: preset.successColor,
        warningColor: preset.warningColor,
        errorColor: preset.errorColor,
        headingFont: preset.headingFont,
        bodyFont: preset.bodyFont,
        baseFontSize: preset.baseFontSize,
        headingWeight: preset.headingWeight,
        layoutStyle: preset.layoutStyle,
        productCardStyle: preset.productCardStyle,
        borderRadius: preset.borderRadius,
        spacing: preset.spacing,
        containerWidth: preset.containerWidth,
        bannerOverlay: preset.bannerOverlay,
        headerStyle: preset.headerStyle,
        headerSticky: preset.headerSticky,
        footerStyle: preset.footerStyle,
        showProductBadge: preset.showProductBadge,
        showQuickAdd: preset.showQuickAdd,
        imageAspectRatio: preset.imageAspectRatio,
        // Preserve user's custom sections, banner text, custom code, branding, themeModel
      },
    })
  } else {
    // Create new customization with theme preset
    return db.storeCustomization.create({
      data: {
        storeId,
        themeId: themeSlug,
        primaryColor: preset.primaryColor,
        secondaryColor: preset.secondaryColor,
        accentColor: preset.accentColor,
        backgroundColor: preset.backgroundColor,
        textColor: preset.textColor,
        surfaceColor: preset.surfaceColor,
        borderColor: preset.borderColor,
        successColor: preset.successColor,
        warningColor: preset.warningColor,
        errorColor: preset.errorColor,
        headingFont: preset.headingFont,
        bodyFont: preset.bodyFont,
        baseFontSize: preset.baseFontSize,
        headingWeight: preset.headingWeight,
        layoutStyle: preset.layoutStyle,
        productCardStyle: preset.productCardStyle,
        borderRadius: preset.borderRadius,
        spacing: preset.spacing,
        containerWidth: preset.containerWidth,
        bannerOverlay: preset.bannerOverlay,
        headerStyle: preset.headerStyle,
        headerSticky: preset.headerSticky,
        footerStyle: preset.footerStyle,
        showProductBadge: preset.showProductBadge,
        showQuickAdd: preset.showQuickAdd,
        imageAspectRatio: preset.imageAspectRatio,
        showBanner: true,
        showFeatured: true,
        showNewArrivals: true,
        showCategories: true,
        showReviews: true,
        showSocialLinks: true,
        themeModel: 'vitrine',
      },
    })
  }
}

// Get store customization
export async function GET(request: Request) {
  try {
    const user = await getUserFromRequest(request as any)
    
    if (!user) {
      return unauthorizedError()
    }
    
    const store = await db.store.findUnique({
      where: { userId: user.id },
      include: { customization: true }
    })
    
    if (!store) {
      return apiError('Loja não encontrada', 404)
    }
    
    return apiResponse({ customization: store.customization })
    
  } catch (error) {
    console.error('Get customization error:', error)
    return apiError('Erro ao buscar personalização', 500)
  }
}

// Update store customization (or apply a theme)
export async function PUT(request: Request) {
  try {
    const user = await getUserFromRequest(request as any)
    
    if (!user) {
      return unauthorizedError()
    }
    
    const store = await db.store.findUnique({
      where: { userId: user.id },
      include: { customization: true }
    })
    
    if (!store) {
      return apiError('Loja não encontrada', 404)
    }
    
    const body = await request.json()
    
    // If applying a theme, handle it separately
    if (body.applyTheme) {
      const themeSlug = body.applyTheme as string
      const customization = await applyTheme(store.id, themeSlug, store.customization)
      return apiResponse({
        message: 'Tema aplicado com sucesso',
        customization
      })
    }
    
    // Regular update
    const validatedData = updateCustomizationSchema.parse(body)
    
    // Sanitize custom code fields
    const sanitizedData: Record<string, any> = { ...validatedData }
    if (sanitizedData.customCss) {
      sanitizedData.customCss = sanitizeCss(sanitizedData.customCss)
    }
    if (sanitizedData.customJs) {
      sanitizedData.customJs = sanitizeJs(sanitizedData.customJs)
    }
    if (sanitizedData.headHtml) {
      sanitizedData.headHtml = sanitizeHeadHtml(sanitizedData.headHtml)
    }
    
    // Validate pageLayout is valid JSON if provided
    if (sanitizedData.pageLayout) {
      try {
        JSON.parse(sanitizedData.pageLayout)
      } catch {
        return apiError('pageLayout deve ser um JSON válido', 400)
      }
    }
    
    const customization = await db.storeCustomization.upsert({
      where: { storeId: store.id },
      update: sanitizedData,
      create: {
        storeId: store.id,
        ...sanitizedData
      }
    })
    
    return apiResponse({
      message: 'Personalização atualizada com sucesso',
      customization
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
    
    console.error('Update customization error:', error)
    return apiError('Erro ao atualizar personalização', 500)
  }
}
