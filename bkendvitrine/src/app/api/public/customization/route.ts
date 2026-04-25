import { db } from '@/lib/db'
import { apiResponse, apiError } from '@/lib/auth'
import { generateCssVariables } from '@/lib/themes'
import { getBlockDefinitionByType, mergeBlockProps } from '@/lib/blocks'

/**
 * GET /api/public/customization?storeId=xxx
 * 
 * Public endpoint for the Astro storefront to fetch theme/customization data.
 * No authentication required — returns only the data needed by the storefront.
 * Returns: CSS variables, custom CSS, head HTML, custom JS, branding, theme model, and page sections.
 */
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const storeId = searchParams.get('storeId')
    const storeSlug = searchParams.get('slug')
    const format = searchParams.get('format') || 'json' // 'json' or 'css'
    const includeBlocks = searchParams.get('includeBlocks') !== 'false' // default: true
    const page = searchParams.get('page') || 'home'
    
    if (!storeId && !storeSlug) {
      return apiError('storeId ou slug é obrigatório', 400)
    }
    
    // Find store
    const where: any = storeId ? { id: storeId } : { slug: storeSlug }
    const store = await db.store.findFirst({
      where: {
        ...where,
        isActive: true,
      },
      include: {
        customization: true,
      }
    })
    
    if (!store) {
      return apiError('Loja não encontrada', 404)
    }
    
    const customization = store.customization
    
    // If CSS format requested, return raw CSS
    if (format === 'css') {
      if (!customization) {
        return new Response('/* No customization found */', {
          headers: { 'Content-Type': 'text/css', 'Cache-Control': 'public, max-age=300' }
        })
      }
      
      const css = generateCssVariables(customization)
      return new Response(css, {
        headers: {
          'Content-Type': 'text/css',
          'Cache-Control': 'public, max-age=300',
          'Access-Control-Allow-Origin': '*',
        }
      })
    }
    
    // JSON format — return full customization for storefront
    const publicData: Record<string, any> = {
      storeId: store.id,
      storeName: store.name,
      storeSlug: store.slug,
      logo: customization?.customLogo || store.logo,
      favicon: customization?.customFavicon || null,
      themeModel: customization?.themeModel || 'vitrine',
      themeId: customization?.themeId || null,
      // Colors
      primaryColor: customization?.primaryColor || '#000000',
      secondaryColor: customization?.secondaryColor || '#666666',
      accentColor: customization?.accentColor || '#FF6B6B',
      backgroundColor: customization?.backgroundColor || '#FFFFFF',
      textColor: customization?.textColor || '#333333',
      surfaceColor: customization?.surfaceColor || '#F9FAFB',
      borderColor: customization?.borderColor || '#E5E7EB',
      successColor: customization?.successColor || '#10B981',
      warningColor: customization?.warningColor || '#F59E0B',
      errorColor: customization?.errorColor || '#EF4444',
      // Typography
      headingFont: customization?.headingFont || 'Inter',
      bodyFont: customization?.bodyFont || 'Inter',
      baseFontSize: customization?.baseFontSize || '16px',
      headingWeight: customization?.headingWeight || '700',
      // Layout
      layoutStyle: customization?.layoutStyle || 'modern',
      productCardStyle: customization?.productCardStyle || 'card',
      productsPerPage: customization?.productsPerPage || 12,
      borderRadius: customization?.borderRadius || '12px',
      spacing: customization?.spacing || 'normal',
      containerWidth: customization?.containerWidth || '1280px',
      // Banner (legacy — kept for backwards compatibility)
      showBanner: customization?.showBanner ?? true,
      bannerTitle: customization?.bannerTitle || null,
      bannerSubtitle: customization?.bannerSubtitle || null,
      bannerHeight: customization?.bannerHeight || 'auto',
      bannerOverlay: customization?.bannerOverlay ?? true,
      // Sections (legacy — kept for backwards compatibility)
      showFeatured: customization?.showFeatured ?? true,
      showNewArrivals: customization?.showNewArrivals ?? true,
      showCategories: customization?.showCategories ?? true,
      showReviews: customization?.showReviews ?? true,
      showSalesCount: customization?.showSalesCount ?? false,
      // Header & Footer
      headerStyle: customization?.headerStyle || 'standard',
      headerSticky: customization?.headerSticky ?? true,
      footerStyle: customization?.footerStyle || 'standard',
      showSocialLinks: customization?.showSocialLinks ?? true,
      // Product Card
      showProductBadge: customization?.showProductBadge ?? true,
      showQuickAdd: customization?.showQuickAdd ?? true,
      showPriceOnHover: customization?.showPriceOnHover ?? false,
      imageAspectRatio: customization?.imageAspectRatio || '1/1',
      // Page Layout (legacy JSON — kept for backwards compatibility)
      pageLayout: customization?.pageLayout ? JSON.parse(customization.pageLayout) : null,
      // Custom code
      customCss: customization?.customCss || null,
      customJs: customization?.customJs || null,
      headHtml: customization?.headHtml || null,
      // Social links from store
      whatsapp: store.whatsapp,
      instagram: store.instagram,
      facebook: store.facebook,
      twitter: store.twitter,
      tiktok: store.tiktok,
    }

    // ── Block-based page sections ──
    if (includeBlocks) {
      const sections = await db.pageSection.findMany({
        where: {
          storeId: store.id,
          page,
          isActive: true,
        },
        orderBy: { position: 'asc' }
      })

      // Resolve each section with its block definition defaults and variation props
      const resolvedSections = await Promise.all(sections.map(async (section) => {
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
              defaultProps: JSON.parse(dbBlockDef.defaultProps as string),
              variations: dbBlockDef.variations ? JSON.parse(dbBlockDef.variations as string) : [],
              configSchema: dbBlockDef.configSchema ? JSON.parse(dbBlockDef.configSchema as string) : [],
            }
          }
        }

        if (!blockDef) {
          // Block definition not found (deleted or invalid type)
          return {
            id: section.id,
            blockType: section.blockType,
            variation: section.variation,
            props: JSON.parse(section.props as string),
            position: section.position,
            page: section.page,
            pageSlug: section.pageSlug,
            parentId: section.parentId,
            width: section.width,
            mobileHidden: section.mobileHidden,
            resolvedProps: JSON.parse(section.props as string),
          }
        }

        const sectionProps = JSON.parse(section.props as string)
        const variationProps = section.variation
          ? (blockDef.variations.find(v => v.id === section.variation)?.props || {})
          : {}

        const resolvedProps = mergeBlockProps(blockDef.defaultProps, variationProps, sectionProps)

        return {
          id: section.id,
          blockType: section.blockType,
          variation: section.variation,
          position: section.position,
          page: section.page,
          pageSlug: section.pageSlug,
          parentId: section.parentId,
          width: section.width,
          mobileHidden: section.mobileHidden,
          resolvedProps,
          blockMeta: {
            name: blockDef.name,
            category: blockDef.category,
            icon: blockDef.icon,
          }
        }
      }))

      publicData.sections = resolvedSections
      publicData.hasBlockLayout = resolvedSections.length > 0
    }
    
    return apiResponse({ customization: publicData })
    
  } catch (error) {
    console.error('Public customization error:', error)
    return apiError('Erro ao buscar personalização', 500)
  }
}
