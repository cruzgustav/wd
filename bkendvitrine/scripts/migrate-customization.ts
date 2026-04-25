#!/usr/bin/env bun

/**
 * Migration Script — Add customization & variant enhancement columns
 * Run this to add new columns for the customization features:
 *   - store_customizations: themeModel, pageLayout, customFavicon, customLogo
 *   - product_variants: comparePrice, image, hexColor, sizeChart, isDefault
 *   - New themes table
 * 
 * Usage:
 *   bun run scripts/migrate-customization.ts
 */

import { neon } from '@neondatabase/serverless'

const connectionString = process.env.DATABASE_URL
if (!connectionString) {
  console.error('❌ DATABASE_URL is not set')
  process.exit(1)
}

const sql = neon(connectionString)

async function migrate() {
  console.log('🚀 Starting customization migration...')
  
  // ── 1. Add new columns to store_customizations ──
  console.log('\n📋 Adding columns to store_customizations...')
  
  const customizationsAlter = [
    `ALTER TABLE store_customizations ADD COLUMN IF NOT EXISTS "themeModel" TEXT DEFAULT 'vitrine'`,
    `ALTER TABLE store_customizations ADD COLUMN IF NOT EXISTS "pageLayout" TEXT`,
    `ALTER TABLE store_customizations ADD COLUMN IF NOT EXISTS "customFavicon" TEXT`,
    `ALTER TABLE store_customizations ADD COLUMN IF NOT EXISTS "customLogo" TEXT`,
  ]
  
  for (const stmt of customizationsAlter) {
    try {
      await sql(stmt)
      console.log(`  ✅ ${stmt.match(/"(\w+)"/)?.[1] || 'column'} added`)
    } catch (err: any) {
      if (err.message?.includes('already exists')) {
        console.log(`  ⏭️  Column already exists, skipping`)
      } else {
        console.error(`  ❌ Error: ${err.message}`)
      }
    }
  }
  
  // ── 2. Add new columns to product_variants ──
  console.log('\n📋 Adding columns to product_variants...')
  
  const variantsAlter = [
    `ALTER TABLE product_variants ADD COLUMN IF NOT EXISTS "comparePrice" DOUBLE PRECISION`,
    `ALTER TABLE product_variants ADD COLUMN IF NOT EXISTS "image" TEXT`,
    `ALTER TABLE product_variants ADD COLUMN IF NOT EXISTS "hexColor" TEXT`,
    `ALTER TABLE product_variants ADD COLUMN IF NOT EXISTS "sizeChart" TEXT`,
    `ALTER TABLE product_variants ADD COLUMN IF NOT EXISTS "isDefault" BOOLEAN DEFAULT false`,
  ]
  
  for (const stmt of variantsAlter) {
    try {
      await sql(stmt)
      console.log(`  ✅ ${stmt.match(/"(\w+)"/)?.[1] || 'column'} added`)
    } catch (err: any) {
      if (err.message?.includes('already exists')) {
        console.log(`  ⏭️  Column already exists, skipping`)
      } else {
        console.error(`  ❌ Error: ${err.message}`)
      }
    }
  }
  
  // ── 3. Create themes table ──
  console.log('\n📋 Creating themes table...')
  
  try {
    await sql(`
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
    console.log('  ✅ themes table created')
  } catch (err: any) {
    if (err.message?.includes('already exists')) {
      console.log('  ⏭️  themes table already exists, skipping')
    } else {
      console.error(`  ❌ Error: ${err.message}`)
    }
  }
  
  // ── 4. Seed built-in themes into DB ──
  console.log('\n📋 Seeding built-in themes into DB...')
  
  // Import from themes.ts — we'll use inline data since we can't import TS modules easily
  const builtinThemes = [
    {
      id: 'theme-modern', name: 'Modern', slug: 'modern',
      description: 'Layout limpo e contemporâneo com cantos arredondados e espaçamento generoso.',
      category: 'modern', isBuiltIn: true,
      preset: JSON.stringify({
        primaryColor: '#000000', secondaryColor: '#666666', accentColor: '#FF6B6B',
        backgroundColor: '#FFFFFF', textColor: '#333333', surfaceColor: '#F9FAFB',
        borderColor: '#E5E7EB', successColor: '#10B981', warningColor: '#F59E0B',
        errorColor: '#EF4444', headingFont: 'Inter', bodyFont: 'Inter',
        baseFontSize: '16px', headingWeight: '700', layoutStyle: 'modern',
        productCardStyle: 'card', borderRadius: '12px', spacing: 'normal',
        containerWidth: '1280px', bannerOverlay: true, headerStyle: 'standard',
        headerSticky: true, footerStyle: 'standard', showProductBadge: true,
        showQuickAdd: true, imageAspectRatio: '1/1',
      })
    },
    {
      id: 'theme-minimal', name: 'Minimal', slug: 'minimal',
      description: 'Design minimalista com muito espaço em branco e tipografia elegante.',
      category: 'minimal', isBuiltIn: true,
      preset: JSON.stringify({
        primaryColor: '#1A1A1A', secondaryColor: '#999999', accentColor: '#C9A96E',
        backgroundColor: '#FFFFFF', textColor: '#2D2D2D', surfaceColor: '#FAFAFA',
        borderColor: '#EEEEEE', successColor: '#2D8A56', warningColor: '#D4A843',
        errorColor: '#C53030', headingFont: 'Playfair Display', bodyFont: 'Inter',
        baseFontSize: '16px', headingWeight: '600', layoutStyle: 'minimal',
        productCardStyle: 'card', borderRadius: '4px', spacing: 'spacious',
        containerWidth: '1200px', bannerOverlay: true, headerStyle: 'minimal',
        headerSticky: true, footerStyle: 'minimal', showProductBadge: false,
        showQuickAdd: false, imageAspectRatio: '3/4',
      })
    },
    {
      id: 'theme-bold', name: 'Bold', slug: 'bold',
      description: 'Visual marcante com cores vibrantes e tipografia forte.',
      category: 'bold', isBuiltIn: true,
      preset: JSON.stringify({
        primaryColor: '#111111', secondaryColor: '#888888', accentColor: '#7C3AED',
        backgroundColor: '#FFFFFF', textColor: '#1F2937', surfaceColor: '#F3F4F6',
        borderColor: '#D1D5DB', successColor: '#059669', warningColor: '#D97706',
        errorColor: '#DC2626', headingFont: 'Space Grotesk', bodyFont: 'Inter',
        baseFontSize: '16px', headingWeight: '800', layoutStyle: 'bold',
        productCardStyle: 'elevated', borderRadius: '16px', spacing: 'compact',
        containerWidth: '1400px', bannerOverlay: false, headerStyle: 'standard',
        headerSticky: true, footerStyle: 'expanded', showProductBadge: true,
        showQuickAdd: true, imageAspectRatio: '1/1',
      })
    },
    {
      id: 'theme-elegant', name: 'Elegante', slug: 'elegant',
      description: 'Sofisticação com tons neutros, serifas refinadas e detalhes dourados.',
      category: 'elegant', isBuiltIn: true,
      preset: JSON.stringify({
        primaryColor: '#2C1810', secondaryColor: '#8B7355', accentColor: '#B8860B',
        backgroundColor: '#FDFBF7', textColor: '#3E2723', surfaceColor: '#F5F0E8',
        borderColor: '#E0D5C5', successColor: '#558B2F', warningColor: '#F9A825',
        errorColor: '#C62828', headingFont: 'Cormorant Garamond', bodyFont: 'Lora',
        baseFontSize: '17px', headingWeight: '600', layoutStyle: 'elegant',
        productCardStyle: 'card', borderRadius: '8px', spacing: 'spacious',
        containerWidth: '1100px', bannerOverlay: true, headerStyle: 'centered',
        headerSticky: false, footerStyle: 'expanded', showProductBadge: true,
        showQuickAdd: false, imageAspectRatio: '4/3',
      })
    },
    {
      id: 'theme-classic', name: 'Clássico', slug: 'classic',
      description: 'Layout tradicional e confiável com navegação familiar.',
      category: 'classic', isBuiltIn: true,
      preset: JSON.stringify({
        primaryColor: '#1E3A5F', secondaryColor: '#6B7280', accentColor: '#E53E3E',
        backgroundColor: '#FFFFFF', textColor: '#1F2937', surfaceColor: '#F9FAFB',
        borderColor: '#E5E7EB', successColor: '#38A169', warningColor: '#D69E2E',
        errorColor: '#E53E3E', headingFont: 'Merriweather', bodyFont: 'Open Sans',
        baseFontSize: '16px', headingWeight: '700', layoutStyle: 'classic',
        productCardStyle: 'card', borderRadius: '6px', spacing: 'normal',
        containerWidth: '1280px', bannerOverlay: true, headerStyle: 'standard',
        headerSticky: true, footerStyle: 'standard', showProductBadge: true,
        showQuickAdd: true, imageAspectRatio: '1/1',
      })
    },
    {
      id: 'theme-dark', name: 'Dark Mode', slug: 'dark',
      description: 'Tema escuro moderno com alto contraste e visual noturno.',
      category: 'dark', isBuiltIn: true,
      preset: JSON.stringify({
        primaryColor: '#E5E7EB', secondaryColor: '#9CA3AF', accentColor: '#818CF8',
        backgroundColor: '#0F172A', textColor: '#F1F5F9', surfaceColor: '#1E293B',
        borderColor: '#334155', successColor: '#34D399', warningColor: '#FBBF24',
        errorColor: '#F87171', headingFont: 'Inter', bodyFont: 'Inter',
        baseFontSize: '16px', headingWeight: '700', layoutStyle: 'modern',
        productCardStyle: 'elevated', borderRadius: '12px', spacing: 'normal',
        containerWidth: '1280px', bannerOverlay: false, headerStyle: 'standard',
        headerSticky: true, footerStyle: 'standard', showProductBadge: true,
        showQuickAdd: true, imageAspectRatio: '1/1',
      })
    },
    {
      id: 'theme-tropical', name: 'Tropical', slug: 'tropical',
      description: 'Cores quentes e vibrantes inspiradas no Brasil.',
      category: 'tropical', isBuiltIn: true,
      preset: JSON.stringify({
        primaryColor: '#065F46', secondaryColor: '#6B7280', accentColor: '#F97316',
        backgroundColor: '#FFFBEB', textColor: '#1F2937', surfaceColor: '#FEF3C7',
        borderColor: '#FDE68A', successColor: '#059669', warningColor: '#D97706',
        errorColor: '#DC2626', headingFont: 'Poppins', bodyFont: 'Inter',
        baseFontSize: '16px', headingWeight: '700', layoutStyle: 'modern',
        productCardStyle: 'card', borderRadius: '16px', spacing: 'normal',
        containerWidth: '1280px', bannerOverlay: true, headerStyle: 'standard',
        headerSticky: true, footerStyle: 'expanded', showProductBadge: true,
        showQuickAdd: true, imageAspectRatio: '4/3',
      })
    },
    {
      id: 'theme-neon', name: 'Neon', slug: 'neon',
      description: 'Visual cyberpunk com cores neon e gradientes.',
      category: 'dark', isBuiltIn: true,
      preset: JSON.stringify({
        primaryColor: '#00FF88', secondaryColor: '#A78BFA', accentColor: '#FF00FF',
        backgroundColor: '#0A0A0F', textColor: '#E2E8F0', surfaceColor: '#141420',
        borderColor: '#2D2D44', successColor: '#00FF88', warningColor: '#FFD700',
        errorColor: '#FF4444', headingFont: 'Orbitron', bodyFont: 'Inter',
        baseFontSize: '16px', headingWeight: '800', layoutStyle: 'bold',
        productCardStyle: 'elevated', borderRadius: '16px', spacing: 'compact',
        containerWidth: '1400px', bannerOverlay: false, headerStyle: 'standard',
        headerSticky: true, footerStyle: 'expanded', showProductBadge: true,
        showQuickAdd: true, imageAspectRatio: '1/1',
      })
    },
    {
      id: 'theme-pastel', name: 'Pastel', slug: 'pastel',
      description: 'Tons suaves e delicados com visual acolhedor.',
      category: 'elegant', isBuiltIn: true,
      preset: JSON.stringify({
        primaryColor: '#6B7FA6', secondaryColor: '#A8B5C8', accentColor: '#E8A0BF',
        backgroundColor: '#FAFAFE', textColor: '#4A5568', surfaceColor: '#F0EDF7',
        borderColor: '#E2D9F3', successColor: '#81C995', warningColor: '#FFD93D',
        errorColor: '#FF6B6B', headingFont: 'Quicksand', bodyFont: 'Nunito',
        baseFontSize: '16px', headingWeight: '600', layoutStyle: 'elegant',
        productCardStyle: 'card', borderRadius: '20px', spacing: 'spacious',
        containerWidth: '1200px', bannerOverlay: true, headerStyle: 'centered',
        headerSticky: false, footerStyle: 'minimal', showProductBadge: true,
        showQuickAdd: false, imageAspectRatio: '3/4',
      })
    },
    {
      id: 'theme-retail', name: 'Retail', slug: 'retail',
      description: 'Layout otimizado para conversão com badges de desconto e CTAs fortes.',
      category: 'classic', isBuiltIn: true,
      preset: JSON.stringify({
        primaryColor: '#DC2626', secondaryColor: '#6B7280', accentColor: '#F59E0B',
        backgroundColor: '#FFFFFF', textColor: '#111827', surfaceColor: '#F9FAFB',
        borderColor: '#E5E7EB', successColor: '#059669', warningColor: '#D97706',
        errorColor: '#DC2626', headingFont: 'Inter', bodyFont: 'Inter',
        baseFontSize: '15px', headingWeight: '800', layoutStyle: 'modern',
        productCardStyle: 'compact', borderRadius: '8px', spacing: 'compact',
        containerWidth: '1400px', bannerOverlay: true, headerStyle: 'standard',
        headerSticky: true, footerStyle: 'standard', showProductBadge: true,
        showQuickAdd: true, imageAspectRatio: '1/1',
      })
    },
  ]
  
  for (const theme of builtinThemes) {
    try {
      await sql`
        INSERT INTO themes ("id", "name", "slug", "description", "category", "isBuiltIn", "isActive", "preset", "createdAt", "updatedAt")
        VALUES (${theme.id}, ${theme.name}, ${theme.slug}, ${theme.description}, ${theme.category}, ${theme.isBuiltIn}, true, ${theme.preset}, NOW(), NOW())
        ON CONFLICT ("slug") DO UPDATE SET
          "name" = EXCLUDED."name",
          "description" = EXCLUDED."description",
          "preset" = EXCLUDED."preset",
          "updatedAt" = NOW()
      `
      console.log(`  ✅ ${theme.name} synced`)
    } catch (err: any) {
      console.error(`  ❌ Error syncing ${theme.name}: ${err.message}`)
    }
  }
  
  // ── 5. Verify migration ──
  console.log('\n📋 Verifying migration...')
  
  try {
    const cols = await sql`SELECT column_name FROM information_schema.columns WHERE table_name = 'store_customizations' ORDER BY ordinal_position`
    console.log(`  store_customizations columns: ${cols.map((c: any) => c.column_name).join(', ')}`)
  } catch (e: any) {
    console.error(`  ❌ ${e.message}`)
  }
  
  try {
    const cols = await sql`SELECT column_name FROM information_schema.columns WHERE table_name = 'product_variants' ORDER BY ordinal_position`
    console.log(`  product_variants columns: ${cols.map((c: any) => c.column_name).join(', ')}`)
  } catch (e: any) {
    console.error(`  ❌ ${e.message}`)
  }
  
  try {
    const count = await sql`SELECT COUNT(*)::int as count FROM themes`
    console.log(`  themes table: ${count[0].count} themes`)
  } catch (e: any) {
    console.error(`  ❌ ${e.message}`)
  }
  
  console.log('\n✅ Migration completed successfully!')
}

migrate()
  .catch((e) => {
    console.error('❌ Migration error:', e)
    process.exit(1)
  })
