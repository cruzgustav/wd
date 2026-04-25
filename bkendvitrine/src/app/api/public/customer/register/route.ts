import { db } from '@/lib/db'
import { hashPassword, apiResponse, apiError } from '@/lib/auth'
import { z } from 'zod'

const registerSchema = z.object({
  name: z.string().min(2, 'Nome deve ter pelo menos 2 caracteres'),
  email: z.string().email('E-mail inválido'),
  phone: z.string().optional(),
  password: z.string().min(6, 'Senha deve ter pelo menos 6 caracteres'),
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
    const validatedData = registerSchema.parse(body)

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

    // 2. Check if customer already exists for this store+email (use actual store.id)
    const existingCustomer = await db.customer.findFirst({
      where: { storeId: store.id, email: validatedData.email }
    })

    if (existingCustomer) {
      // If customer exists but has no password (created via checkout), allow them to set one
      const existingPassword = (existingCustomer as any).password
      if (!existingPassword) {
        const hashedPassword = await hashPassword(validatedData.password)
        const updatedCustomer = await db.customer.update({
          where: { id: existingCustomer.id },
          data: {
            name: validatedData.name,
            phone: validatedData.phone || existingCustomer.phone,
            password: hashedPassword,
          }
        })
        const token = generateCustomerToken(updatedCustomer.id, updatedCustomer.storeId, updatedCustomer.email)
        return apiResponse({
          message: 'Conta criada com sucesso',
          customer: {
            id: updatedCustomer.id,
            name: updatedCustomer.name,
            email: updatedCustomer.email,
            phone: updatedCustomer.phone,
            document: updatedCustomer.document,
            storeId: updatedCustomer.storeId
          },
          token
        }, 200)
      }
      // Customer already has a password set — they should log in instead
      return apiError('Já existe uma conta com este e-mail. Faça login.', 409)
    }

    // 3. Hash the password
    const hashedPassword = await hashPassword(validatedData.password)

    // 4. Create the customer with hashed password (use actual store.id)
    const customer = await db.customer.create({
      data: {
        storeId: store.id,
        name: validatedData.name,
        email: validatedData.email,
        phone: validatedData.phone,
        password: hashedPassword,
      }
    })

    // 5. Generate customer token
    const token = generateCustomerToken(customer.id, customer.storeId, customer.email)

    return apiResponse({
      message: 'Conta criada com sucesso',
      customer: {
        id: customer.id,
        name: customer.name,
        email: customer.email,
        phone: customer.phone,
        document: customer.document,
        storeId: customer.storeId
      },
      token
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

    console.error('Customer register error:', error)
    const errMsg = error instanceof Error ? error.message : String(error)
    return apiError(`Erro ao criar conta: ${errMsg}`, 500)
  }
}
