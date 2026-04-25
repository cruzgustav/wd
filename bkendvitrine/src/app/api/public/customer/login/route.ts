import { db } from '@/lib/db'
import { verifyPassword, apiResponse, apiError } from '@/lib/auth'
import { z } from 'zod'

const loginSchema = z.object({
  email: z.string().email('E-mail inválido'),
  password: z.string().min(1, 'Senha é obrigatória'),
  storeId: z.string().min(1, 'ID da loja é obrigatório')
})

// Customer-specific token
function generateCustomerToken(customerId: string, storeId: string, email: string): string {
  const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }))
  const payload = btoa(JSON.stringify({
    customerId,
    storeId,
    email,
    type: 'customer',
    exp: Date.now() + 30 * 24 * 60 * 60 * 1000 // 30 days
  }))
  const signature = btoa(`${header}.${payload}.${process.env.JWT_SECRET || 'default-secret-key'}`)
  return `${header}.${payload}.${signature}`
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const validatedData = loginSchema.parse(body)

    // 1. Validate store exists (accept id, userId, or slug)
    const store = await db.store.findFirst({
      where: {
        OR: [
          { id: validatedData.storeId },
          { userId: validatedData.storeId },
          { slug: validatedData.storeId }
        ]
      }
    })

    if (!store) {
      return apiError('Loja não encontrada', 404)
    }

    // 2. Find customer by storeId + email (use actual store.id)
    const customer = await db.customer.findFirst({
      where: { storeId: store.id, email: validatedData.email }
    })

    if (!customer) {
      return apiError('E-mail ou senha inválidos', 401)
    }

    // 3. Verify password
    const customerPassword = (customer as any).password
    if (!customerPassword) {
      // Customer exists but has no password yet (created via checkout)
      // They need to register/set a password first
      return apiError('Esta conta ainda não tem senha definida. Por favor, crie uma conta primeiro.', 401)
    }

    const isValid = await verifyPassword(validatedData.password, customerPassword)
    if (!isValid) {
      return apiError('E-mail ou senha inválidos', 401)
    }

    // 4. Generate customer token
    const token = generateCustomerToken(customer.id, customer.storeId, customer.email)

    return apiResponse({
      message: 'Login realizado com sucesso',
      customer: {
        id: customer.id,
        name: customer.name,
        email: customer.email,
        phone: customer.phone,
        document: customer.document,
        storeId: customer.storeId
      },
      token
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

    console.error('Customer login error:', error)
    return apiError('Erro ao fazer login', 500)
  }
}
