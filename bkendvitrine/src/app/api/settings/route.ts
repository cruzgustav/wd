
import { db } from '@/lib/db'
import { getUserFromRequest, apiResponse, apiError, unauthorizedError } from '@/lib/auth'
import { z } from 'zod'

const updateSettingsSchema = z.object({
  businessHours: z.string().optional().nullable(),
  emailNotifications: z.boolean().optional().nullable(),
  smsNotifications: z.boolean().optional().nullable(),
  orderConfirmation: z.boolean().optional().nullable(),
  orderShipped: z.boolean().optional().nullable(),
  orderDelivered: z.boolean().optional().nullable(),
  freeShippingMin: z.number().min(0).nullable().optional(),
  defaultShipping: z.number().min(0).nullable().optional(),
  taxEnabled: z.boolean().optional().nullable(),
  taxRate: z.number().min(0).max(100).optional().nullable(),
  taxIncluded: z.boolean().optional().nullable(),
  requireLogin: z.boolean().optional().nullable(),
  guestCheckout: z.boolean().optional().nullable(),
  minOrderAmount: z.number().min(0).nullable().optional(),
  acceptCreditCard: z.boolean().optional().nullable(),
  acceptPix: z.boolean().optional().nullable(),
  acceptBoleto: z.boolean().optional().nullable(),
  termsUrl: z.string().url().or(z.literal("")).nullable().optional(),
  privacyUrl: z.string().url().or(z.literal("")).nullable().optional(),
  refundPolicy: z.string().optional().nullable()
})

// Get store settings
export async function GET(request: Request) {
  try {
    const user = await getUserFromRequest(request as any)

    if (!user) {
      return unauthorizedError()
    }

    const store = await db.store.findUnique({
      where: { userId: user.id },
      include: { settings: true }
    })

    if (!store) {
      return apiError('Loja não encontrada', 404)
    }

    return apiResponse({ settings: store.settings })

  } catch (error) {
    console.error('Get settings error:', error)
    return apiError('Erro ao buscar configurações', 500)
  }
}

// Update store settings
export async function PUT(request: Request) {
  try {
    const user = await getUserFromRequest(request as any)

    if (!user) {
      return unauthorizedError()
    }

    const store = await db.store.findUnique({
      where: { userId: user.id }
    })

    if (!store) {
      return apiError('Loja não encontrada', 404)
    }

    const body = await request.json()

    // Clean data: strip null/empty values and DB-internal fields
    const cleanData: Record<string, any> = {}
    for (const [key, value] of Object.entries(body)) {
      // Skip DB-internal fields
      if (['id', 'storeId', 'createdAt', 'updatedAt'].includes(key)) continue
      // Skip empty strings for URL fields
      if ((key === 'termsUrl' || key === 'privacyUrl') && (value === '' || value === null)) continue
      // Skip undefined
      if (value === undefined) continue
      cleanData[key] = value
    }

    console.log('[Settings PUT] Clean data:', JSON.stringify(cleanData, null, 2))

    const validatedData = updateSettingsSchema.parse(cleanData)

    const settings = await db.storeSetting.upsert({
      where: { storeId: store.id },
      update: validatedData,
      create: {
        storeId: store.id,
        ...validatedData
      }
    })

    return apiResponse({
      message: 'Configurações atualizadas com sucesso',
      settings
    })

  } catch (error) {
    if (error instanceof z.ZodError) {
      console.error('[Settings PUT] Zod validation error:', JSON.stringify(error.errors, null, 2))
      const details = error.errors.map(e => `${e.path.join('.')}: ${e.message}`).join('; ')
      return apiError(`Dados inválidos: ${details}`, 400)
    }

    console.error('Update settings error:', error)
    return apiError('Erro ao atualizar configurações', 500)
  }
}
