/**
 * System Themes — Pre-defined visual presets that store owners can apply.
 * Each theme defines a complete set of colors, typography, spacing, and layout defaults.
 * When a theme is applied, its values are copied into StoreCustomization,
 * so the store owner can then customize individual fields on top of the theme.
 *
 * Themes can also be stored in the DB (themes table) for admin-created themes.
 * The hybrid approach: built-in themes are defined here + synced to DB;
 * custom themes exist only in DB.
 */

export interface SystemTheme {
  id: string
  name: string
  slug: string
  description: string
  thumbnail: string // Preview image URL
  category: 'modern' | 'classic' | 'minimal' | 'bold' | 'elegant' | 'dark' | 'tropical'
  preset: {
    primaryColor: string
    secondaryColor: string
    accentColor: string
    backgroundColor: string
    textColor: string
    surfaceColor: string
    borderColor: string
    successColor: string
    warningColor: string
    errorColor: string
    headingFont: string
    bodyFont: string
    baseFontSize: string
    headingWeight: string
    layoutStyle: string
    productCardStyle: string
    borderRadius: string
    spacing: string
    containerWidth: string
    bannerOverlay: boolean
    headerStyle: string
    headerSticky: boolean
    footerStyle: string
    showProductBadge: boolean
    showQuickAdd: boolean
    imageAspectRatio: string
  }
}

/**
 * Theme Models — Different page layout structures.
 * Controls the overall structure/flow of the storefront.
 */
export const THEME_MODELS = [
  {
    id: 'vitrine',
    name: 'Vitrine',
    description: 'Layout padrão com banner hero, produtos em destaque e categorias. Ideal para lojas gerais.',
    sections: ['banner', 'featured', 'categories', 'newArrivals', 'reviews'],
  },
  {
    id: 'catalog',
    name: 'Catálogo',
    description: 'Foco em listagem de produtos com filtros laterais. Perfeito para lojas com muitos produtos.',
    sections: ['categories', 'products', 'filters'],
  },
  {
    id: 'landing',
    name: 'Landing Page',
    description: 'Página de venda única com seções de benefícios, depoimentos e CTA. Ótimo para campanhas.',
    sections: ['hero', 'benefits', 'products', 'testimonials', 'cta'],
  },
  {
    id: 'single-product',
    name: 'Produto Único',
    description: 'Página dedicada a um produto com galeria, variantes e descrição detalhada.',
    sections: ['product', 'related', 'reviews'],
  },
  {
    id: 'marketplace',
    name: 'Marketplace',
    description: 'Layout tipo marketplace com múltiplas categorias, ofertas e navegação expandida.',
    sections: ['banner', 'deals', 'categories', 'featured', 'newArrivals'],
  },
] as const

export const SYSTEM_THEMES: SystemTheme[] = [
  {
    id: 'theme-modern',
    name: 'Modern',
    slug: 'modern',
    description: 'Layout limpo e contemporâneo com cantos arredondados e espaçamento generoso. Ideal para lojas de moda, tech e lifestyle.',
    thumbnail: '/themes/modern.png',
    category: 'modern',
    preset: {
      primaryColor: '#000000',
      secondaryColor: '#666666',
      accentColor: '#FF6B6B',
      backgroundColor: '#FFFFFF',
      textColor: '#333333',
      surfaceColor: '#F9FAFB',
      borderColor: '#E5E7EB',
      successColor: '#10B981',
      warningColor: '#F59E0B',
      errorColor: '#EF4444',
      headingFont: 'Inter',
      bodyFont: 'Inter',
      baseFontSize: '16px',
      headingWeight: '700',
      layoutStyle: 'modern',
      productCardStyle: 'card',
      borderRadius: '12px',
      spacing: 'normal',
      containerWidth: '1280px',
      bannerOverlay: true,
      headerStyle: 'standard',
      headerSticky: true,
      footerStyle: 'standard',
      showProductBadge: true,
      showQuickAdd: true,
      imageAspectRatio: '1/1',
    },
  },
  {
    id: 'theme-minimal',
    name: 'Minimal',
    slug: 'minimal',
    description: 'Design minimalista com muito espaço em branco, tipografia elegante e foco total nos produtos. Perfeito para marcas premium.',
    thumbnail: '/themes/minimal.png',
    category: 'minimal',
    preset: {
      primaryColor: '#1A1A1A',
      secondaryColor: '#999999',
      accentColor: '#C9A96E',
      backgroundColor: '#FFFFFF',
      textColor: '#2D2D2D',
      surfaceColor: '#FAFAFA',
      borderColor: '#EEEEEE',
      successColor: '#2D8A56',
      warningColor: '#D4A843',
      errorColor: '#C53030',
      headingFont: 'Playfair Display',
      bodyFont: 'Inter',
      baseFontSize: '16px',
      headingWeight: '600',
      layoutStyle: 'minimal',
      productCardStyle: 'card',
      borderRadius: '4px',
      spacing: 'spacious',
      containerWidth: '1200px',
      bannerOverlay: true,
      headerStyle: 'minimal',
      headerSticky: true,
      footerStyle: 'minimal',
      showProductBadge: false,
      showQuickAdd: false,
      imageAspectRatio: '3/4',
    },
  },
  {
    id: 'theme-bold',
    name: 'Bold',
    slug: 'bold',
    description: 'Visual marcante com cores vibrantes, tipografia forte e elementos de destaque. Ótimo para streetwear, esports e marcas jovens.',
    thumbnail: '/themes/bold.png',
    category: 'bold',
    preset: {
      primaryColor: '#111111',
      secondaryColor: '#888888',
      accentColor: '#7C3AED',
      backgroundColor: '#FFFFFF',
      textColor: '#1F2937',
      surfaceColor: '#F3F4F6',
      borderColor: '#D1D5DB',
      successColor: '#059669',
      warningColor: '#D97706',
      errorColor: '#DC2626',
      headingFont: 'Space Grotesk',
      bodyFont: 'Inter',
      baseFontSize: '16px',
      headingWeight: '800',
      layoutStyle: 'bold',
      productCardStyle: 'elevated',
      borderRadius: '16px',
      spacing: 'compact',
      containerWidth: '1400px',
      bannerOverlay: false,
      headerStyle: 'standard',
      headerSticky: true,
      footerStyle: 'expanded',
      showProductBadge: true,
      showQuickAdd: true,
      imageAspectRatio: '1/1',
    },
  },
  {
    id: 'theme-elegant',
    name: 'Elegante',
    slug: 'elegant',
    description: 'Sofisticação com tons neutros, serifas refinadas e detalhes dourados. Ideal para joias, cosméticos e marcas de luxo.',
    thumbnail: '/themes/elegant.png',
    category: 'elegant',
    preset: {
      primaryColor: '#2C1810',
      secondaryColor: '#8B7355',
      accentColor: '#B8860B',
      backgroundColor: '#FDFBF7',
      textColor: '#3E2723',
      surfaceColor: '#F5F0E8',
      borderColor: '#E0D5C5',
      successColor: '#558B2F',
      warningColor: '#F9A825',
      errorColor: '#C62828',
      headingFont: 'Cormorant Garamond',
      bodyFont: 'Lora',
      baseFontSize: '17px',
      headingWeight: '600',
      layoutStyle: 'elegant',
      productCardStyle: 'card',
      borderRadius: '8px',
      spacing: 'spacious',
      containerWidth: '1100px',
      bannerOverlay: true,
      headerStyle: 'centered',
      headerSticky: false,
      footerStyle: 'expanded',
      showProductBadge: true,
      showQuickAdd: false,
      imageAspectRatio: '4/3',
    },
  },
  {
    id: 'theme-classic',
    name: 'Clássico',
    slug: 'classic',
    description: 'Layout tradicional e confiável, com navegação familiar e estrutura bem definida. Perfeito para lojas gerais e marketplace.',
    thumbnail: '/themes/classic.png',
    category: 'classic',
    preset: {
      primaryColor: '#1E3A5F',
      secondaryColor: '#6B7280',
      accentColor: '#E53E3E',
      backgroundColor: '#FFFFFF',
      textColor: '#1F2937',
      surfaceColor: '#F9FAFB',
      borderColor: '#E5E7EB',
      successColor: '#38A169',
      warningColor: '#D69E2E',
      errorColor: '#E53E3E',
      headingFont: 'Merriweather',
      bodyFont: 'Open Sans',
      baseFontSize: '16px',
      headingWeight: '700',
      layoutStyle: 'classic',
      productCardStyle: 'card',
      borderRadius: '6px',
      spacing: 'normal',
      containerWidth: '1280px',
      bannerOverlay: true,
      headerStyle: 'standard',
      headerSticky: true,
      footerStyle: 'standard',
      showProductBadge: true,
      showQuickAdd: true,
      imageAspectRatio: '1/1',
    },
  },
  {
    id: 'theme-dark',
    name: 'Dark Mode',
    slug: 'dark',
    description: 'Tema escuro moderno com alto contraste e visual noturno. Excelente para tech, gaming e produtos digitais.',
    thumbnail: '/themes/dark.png',
    category: 'dark',
    preset: {
      primaryColor: '#E5E7EB',
      secondaryColor: '#9CA3AF',
      accentColor: '#818CF8',
      backgroundColor: '#0F172A',
      textColor: '#F1F5F9',
      surfaceColor: '#1E293B',
      borderColor: '#334155',
      successColor: '#34D399',
      warningColor: '#FBBF24',
      errorColor: '#F87171',
      headingFont: 'Inter',
      bodyFont: 'Inter',
      baseFontSize: '16px',
      headingWeight: '700',
      layoutStyle: 'modern',
      productCardStyle: 'elevated',
      borderRadius: '12px',
      spacing: 'normal',
      containerWidth: '1280px',
      bannerOverlay: false,
      headerStyle: 'standard',
      headerSticky: true,
      footerStyle: 'standard',
      showProductBadge: true,
      showQuickAdd: true,
      imageAspectRatio: '1/1',
    },
  },
  {
    id: 'theme-tropical',
    name: 'Tropical',
    slug: 'tropical',
    description: 'Cores quentes e vibrantes inspiradas no Brasil. Perfeito para moda praia, artesanato e produtos tropicais.',
    thumbnail: '/themes/tropical.png',
    category: 'tropical',
    preset: {
      primaryColor: '#065F46',
      secondaryColor: '#6B7280',
      accentColor: '#F97316',
      backgroundColor: '#FFFBEB',
      textColor: '#1F2937',
      surfaceColor: '#FEF3C7',
      borderColor: '#FDE68A',
      successColor: '#059669',
      warningColor: '#D97706',
      errorColor: '#DC2626',
      headingFont: 'Poppins',
      bodyFont: 'Inter',
      baseFontSize: '16px',
      headingWeight: '700',
      layoutStyle: 'modern',
      productCardStyle: 'card',
      borderRadius: '16px',
      spacing: 'normal',
      containerWidth: '1280px',
      bannerOverlay: true,
      headerStyle: 'standard',
      headerSticky: true,
      footerStyle: 'expanded',
      showProductBadge: true,
      showQuickAdd: true,
      imageAspectRatio: '4/3',
    },
  },
  {
    id: 'theme-neon',
    name: 'Neon',
    slug: 'neon',
    description: 'Visual cyberpunk com cores neon, gradientes e efeitos brilhantes. Perfeito para produtos digitais, NFTs e marcas ousadas.',
    thumbnail: '/themes/neon.png',
    category: 'dark',
    preset: {
      primaryColor: '#00FF88',
      secondaryColor: '#A78BFA',
      accentColor: '#FF00FF',
      backgroundColor: '#0A0A0F',
      textColor: '#E2E8F0',
      surfaceColor: '#141420',
      borderColor: '#2D2D44',
      successColor: '#00FF88',
      warningColor: '#FFD700',
      errorColor: '#FF4444',
      headingFont: 'Orbitron',
      bodyFont: 'Inter',
      baseFontSize: '16px',
      headingWeight: '800',
      layoutStyle: 'bold',
      productCardStyle: 'elevated',
      borderRadius: '16px',
      spacing: 'compact',
      containerWidth: '1400px',
      bannerOverlay: false,
      headerStyle: 'standard',
      headerSticky: true,
      footerStyle: 'expanded',
      showProductBadge: true,
      showQuickAdd: true,
      imageAspectRatio: '1/1',
    },
  },
  {
    id: 'theme-pastel',
    name: 'Pastel',
    slug: 'pastel',
    description: 'Tons suaves e delicados com visual acolhedor. Ideal para infantil, cosméticos, papelaria e marcas femininas.',
    thumbnail: '/themes/pastel.png',
    category: 'elegant',
    preset: {
      primaryColor: '#6B7FA6',
      secondaryColor: '#A8B5C8',
      accentColor: '#E8A0BF',
      backgroundColor: '#FAFAFE',
      textColor: '#4A5568',
      surfaceColor: '#F0EDF7',
      borderColor: '#E2D9F3',
      successColor: '#81C995',
      warningColor: '#FFD93D',
      errorColor: '#FF6B6B',
      headingFont: 'Quicksand',
      bodyFont: 'Nunito',
      baseFontSize: '16px',
      headingWeight: '600',
      layoutStyle: 'elegant',
      productCardStyle: 'card',
      borderRadius: '20px',
      spacing: 'spacious',
      containerWidth: '1200px',
      bannerOverlay: true,
      headerStyle: 'centered',
      headerSticky: false,
      footerStyle: 'minimal',
      showProductBadge: true,
      showQuickAdd: false,
      imageAspectRatio: '3/4',
    },
  },
  {
    id: 'theme-retail',
    name: 'Retail',
    slug: 'retail',
    description: 'Layout otimizado para conversão com badges de desconto, CTAs fortes e grade compacta. Ideal para e-commerce de alto volume.',
    thumbnail: '/themes/retail.png',
    category: 'classic',
    preset: {
      primaryColor: '#DC2626',
      secondaryColor: '#6B7280',
      accentColor: '#F59E0B',
      backgroundColor: '#FFFFFF',
      textColor: '#111827',
      surfaceColor: '#F9FAFB',
      borderColor: '#E5E7EB',
      successColor: '#059669',
      warningColor: '#D97706',
      errorColor: '#DC2626',
      headingFont: 'Inter',
      bodyFont: 'Inter',
      baseFontSize: '15px',
      headingWeight: '800',
      layoutStyle: 'modern',
      productCardStyle: 'compact',
      borderRadius: '8px',
      spacing: 'compact',
      containerWidth: '1400px',
      bannerOverlay: true,
      headerStyle: 'standard',
      headerSticky: true,
      footerStyle: 'standard',
      showProductBadge: true,
      showQuickAdd: true,
      imageAspectRatio: '1/1',
    },
  },
]

/**
 * Get a theme by slug
 */
export function getThemeBySlug(slug: string): SystemTheme | undefined {
  return SYSTEM_THEMES.find(t => t.slug === slug)
}

/**
 * Get all themes
 */
export function getAllThemes(): SystemTheme[] {
  return SYSTEM_THEMES
}

/**
 * Sanitize custom CSS to prevent XSS attacks.
 * Removes script tags, event handlers, and other dangerous patterns.
 */
export function sanitizeCss(css: string): string {
  return css
    .replace(/<script[\s\S]*?<\/script>/gi, '')        // Remove script tags
    .replace(/on\w+\s*=\s*["'][^"']*["']/gi, '')        // Remove event handlers
    .replace(/expression\s*\(/gi, '')                     // Remove CSS expressions
    .replace(/javascript\s*:/gi, '')                      // Remove javascript: URLs
    .replace(/@import\s+/gi, '')                          // Remove @import (could load external CSS)
    .replace(/url\s*\(\s*["']?\s*data:/gi, 'url(')      // Remove data URLs
    .trim()
}

/**
 * Sanitize custom JS to prevent XSS.
 * Very restrictive — only allows safe analytics snippets.
 */
export function sanitizeJs(js: string): string {
  // Only allow known analytics patterns (gtag, fbq, etc.)
  const safePatterns = [
    /gtag\s*\(/,
    /fbq\s*\(/,
    /pintrk\s*\(/,
    /ttq\s*\(/,
    /_hsq\.push/,
    /mixpanel\.track/,
    /amplitude\.getInstance/,
  ]
  
  const lines = js.split('\n')
  const safeLines = lines.filter(line => {
    const trimmed = line.trim()
    if (!trimmed) return true // Keep empty lines
    return safePatterns.some(pattern => pattern.test(trimmed))
  })
  
  return safeLines.join('\n').trim()
}

/**
 * Sanitize head HTML — only allow specific tags (meta, link, script with src)
 */
export function sanitizeHeadHtml(html: string): string {
  return html
    .replace(/<script(?![^>]*\bsrc\s*=)[^>]*>[\s\S]*?<\/script>/gi, '') // Remove inline scripts, keep script[src]
    .replace(/on\w+\s*=\s*["'][^"']*["']/gi, '')                          // Remove event handlers
    .replace(/<iframe[\s\S]*?<\/iframe>/gi, '')                            // Remove iframes
    .replace(/<object[\s\S]*?<\/object>/gi, '')                            // Remove objects
    .replace(/<embed[^>]*>/gi, '')                                          // Remove embeds
    .trim()
}

/**
 * Generate CSS variables from a customization record.
 * Used by the public endpoint to serve theme CSS to the storefront.
 */
export function generateCssVariables(customization: Record<string, any>): string {
  const vars: string[] = []
  
  // Color variables
  const colorMap: Record<string, string> = {
    primaryColor: '--color-primary',
    secondaryColor: '--color-secondary',
    accentColor: '--color-accent',
    backgroundColor: '--color-bg',
    textColor: '--color-text',
    surfaceColor: '--color-surface',
    borderColor: '--color-border',
    successColor: '--color-success',
    warningColor: '--color-warning',
    errorColor: '--color-error',
  }
  
  for (const [field, varName] of Object.entries(colorMap)) {
    if (customization[field]) {
      vars.push(`  ${varName}: ${customization[field]};`)
    }
  }
  
  // Typography variables
  if (customization.headingFont) vars.push(`  --font-heading: '${customization.headingFont}', sans-serif;`)
  if (customization.bodyFont) vars.push(`  --font-body: '${customization.bodyFont}', sans-serif;`)
  if (customization.baseFontSize) vars.push(`  --font-size-base: ${customization.baseFontSize};`)
  if (customization.headingWeight) vars.push(`  --font-heading-weight: ${customization.headingWeight};`)
  
  // Layout variables
  if (customization.borderRadius) vars.push(`  --radius: ${customization.borderRadius};`)
  if (customization.containerWidth) vars.push(`  --container-width: ${customization.containerWidth};`)
  if (customization.imageAspectRatio) vars.push(`  --image-aspect-ratio: ${customization.imageAspectRatio};`)
  
  const spacingMap: Record<string, string> = {
    compact: '0.5rem',
    normal: '1rem',
    spacious: '1.5rem',
  }
  if (customization.spacing) {
    vars.push(`  --spacing: ${spacingMap[customization.spacing] || '1rem'};`)
  }
  
  let css = `:root {\n${vars.join('\n')}\n}`
  
  // Append custom CSS if present
  if (customization.customCss) {
    css += `\n\n/* Custom CSS */\n${customization.customCss}`
  }
  
  return css
}
