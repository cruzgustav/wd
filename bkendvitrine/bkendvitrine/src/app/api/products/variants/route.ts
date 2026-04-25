import { db } from '@/lib/db'
import { getUserFromRequest, apiResponse, apiError, unauthorizedError } from '@/lib/auth'
import { z } from 'zod'

const hexColor = z.string().regex(/^#[0-9A-Fa-f]{6}$/)

const createVariantSchema = z.object({
  productId: z.string(),
  name: z.string().min(1, 'Nome da variação é obrigatório'),
  type: z.enum(['COLOR', 'SIZE', 'TEXT']).default('TEXT'),
  sku: z.string().optional(),
  price: z.number().optional(),
  comparePrice: z.number().positive().optional(),
  quantity: z.number().int().min(0).optional(),
  options: z.any().optional(),
  image: z.string().url().optional().nullable(),
  hexColor: hexColor.optional().nullable(),
  sizeChart: z.string().optional().nullable(),
  isDefault: z.boolean().default(false).optional(),
  sortOrder: z.number().int().min(0).optional(),
})

const updateVariantSchema = z.object({
  name: z.string().min(1).optional(),
  type: z.enum(['COLOR', 'SIZE', 'TEXT']).optional(),
  sku: z.string().optional(),
  price: z.number().optional(),
  comparePrice: z.number().positive().nullable().optional(),
  quantity: z.number().int().min(0).optional(),
  options: z.any().optional(),
  image: z.string().url().nullable().optional(),
  hexColor: hexColor.nullable().optional(),
  sizeChart: z.string().nullable().optional(),
  isDefault: z.boolean().optional(),
  sortOrder: z.number().int().min(0).optional(),
})

/**
 * POST /api/products/variants — Create a new variant for an existing product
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
    const validatedData = createVariantSchema.parse(body)
    
    // Verify product belongs to user's store
    const product = await db.product.findFirst({
      where: { id: validatedData.productId, storeId: store.id }
    })
    if (!product) return apiError('Produto não encontrado', 404)
    
    // If this variant is set as default, unset any existing default
    if (validatedData.isDefault) {
      await db.productVariant.updateMany({
        where: { productId: product.id, isDefault: true },
        data: { isDefault: false }
      })
    }
    
    const variant = await db.productVariant.create({
      data: {
        productId: product.id,
        name: validatedData.name,
        type: validatedData.type,
        sku: validatedData.sku,
        price: validatedData.price,
        comparePrice: validatedData.comparePrice,
        quantity: validatedData.quantity ?? 0,
        options: JSON.stringify(validatedData.options || []),
        image: validatedData.image || null,
        hexColor: validatedData.hexColor || null,
        sizeChart: validatedData.sizeChart || null,
        isDefault: validatedData.isDefault ?? false,
        sortOrder: validatedData.sortOrder ?? 0,
      }
    })
    
    return apiResponse({
      message: 'Variação criada com sucesso',
      variant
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
    
    console.error('Create variant error:', error)
    return apiError('Erro ao criar variação', 500)
  }
}

/**
 * PUT /api/products/variants?id=xxx — Update a variant
 */
export async function PUT(request: Request) {
  try {
    const user = await getUserFromRequest(request as any)
    if (!user) return unauthorizedError()
    
    const store = await db.store.findUnique({
      where: { userId: user.id }
    })
    if (!store) return apiError('Loja não encontrada', 404)
    
    const { searchParams } = new URL(request.url)
    const variantId = searchParams.get('id')
    if (!variantId) return apiError('ID da variação é obrigatório', 400)
    
    // Verify variant belongs to user's product
    const variant = await db.productVariant.findFirst({
      where: { id: variantId }
    })
    if (!variant) return apiError('Variação não encontrada', 404)
    
    const product = await db.product.findFirst({
      where: { id: variant.productId, storeId: store.id }
    })
    if (!product) return apiError('Produto não encontrado', 404)
    
    const body = await request.json()
    const validatedData = updateVariantSchema.parse(body)
    
    // If setting as default, unset any existing default
    if (validatedData.isDefault) {
      await db.productVariant.updateMany({
        where: { productId: product.id, isDefault: true },
        data: { isDefault: false }
      })
    }
    
    const updateData: Record<string, any> = { ...validatedData }
    if (validatedData.options !== undefined) {
      updateData.options = JSON.stringify(validatedData.options)
    }
    
    const updatedVariant = await db.productVariant.update({
      where: { id: variantId },
      data: updateData
    })
    
    return apiResponse({
      message: 'Variação atualizada com sucesso',
      variant: updatedVariant
    })
    
  } catch (error) {
    if (error instanceof z.ZodError) {
      return apiError('Dados inválidos', 400)
    }
    
    console.error('Update variant error:', error)
    return apiError('Erro ao atualizar variação', 500)
  }
}

/**
 * DELETE /api/products/variants?id=xxx — Delete a variant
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
    const variantId = searchParams.get('id')
    if (!variantId) return apiError('ID da variação é obrigatório', 400)
    
    // Verify variant belongs to user's product
    const variant = await db.productVariant.findFirst({
      where: { id: variantId }
    })
    if (!variant) return apiError('Variação não encontrada', 404)
    
    const product = await db.product.findFirst({
      where: { id: variant.productId, storeId: store.id }
    })
    if (!product) return apiError('Produto não encontrado', 404)
    
    // Check if variant has order items
    const orderItemCount = await db.orderItem.count({
      where: { variantId }
    })
    
    if (orderItemCount > 0) {
      // Soft delete — just deactivate by setting quantity to 0 and adding "(Descontinuado)" to name
      await db.productVariant.update({
        where: { id: variantId },
        data: { quantity: 0, name: `${variant.name} (Descontinuado)` }
      })
      return apiResponse({
        message: 'Variação marcada como descontinuada (possui pedidos vinculados)'
      })
    }
    
    await db.productVariant.delete({
      where: { id: variantId }
    })
    
    return apiResponse({
      message: 'Variação excluída com sucesso'
    })
    
  } catch (error) {
    console.error('Delete variant error:', error)
    return apiError('Erro ao excluir variação', 500)
  }
}
