
import { db } from '@/lib/db'
import { getUserFromRequest, apiResponse, apiError, unauthorizedError } from '@/lib/auth'
import { z } from 'zod'

// Schema para validar a criação/edição de coleções
const collectionSchema = z.object({
  name: z.string().min(2, 'O nome deve ter pelo menos 2 caracteres'),
  slug: z.string().min(2, 'O slug é obrigatório'),
  description: z.string().optional().nullable(),
  image: z.string().optional().nullable(),   // Aceita caminhos relativos e null
  title: z.string().optional().nullable(),    // Título opcional do banner
  subtitle: z.string().optional().nullable(), // Subtítulo opcional do banner
  ctaText: z.string().optional().nullable(),  // Texto do botão CTA
  isActive: z.boolean().optional().default(true),
  productIds: z.array(z.string()).optional(), // IDs dos produtos para vincular à coleção
})

// GET: Listar todas as coleções da loja do utilizador (Admin)
export async function GET(request: Request) {
  try {
    const user = await getUserFromRequest(request as any)
    if (!user) return unauthorizedError()

    const store = await db.store.findUnique({
      where: { userId: user.id }
    })

    if (!store) return apiError('Loja não encontrada', 404)

    const collections = await db.collection.findMany({
      where: { storeId: store.id },
      include: {
        products: {
          include: {
            images: {
              where: { isPrimary: true },
              take: 1
            }
          }
        },
        _count: {
          select: { products: true }
        }
      },
      orderBy: { createdAt: 'desc' }
    })

    return apiResponse(collections)
  } catch (error) {
    console.error('List collections error:', error)
    return apiError('Erro ao listar coleções', 500)
  }
}

// POST: Criar uma nova coleção
export async function POST(request: Request) {
  try {
    const user = await getUserFromRequest(request as any)
    if (!user) return unauthorizedError()

    console.log("POST Collections: Criando para o usuário", user.id)

    const store = await db.store.findUnique({
      where: { userId: user.id }
    })

    if (!store) {
      console.error("POST Collections ERROR: Loja não encontrada para este usuário")
      return apiError('Loja não encontrada', 404)
    }

    console.log("POST Collections: Loja encontrada ID ->", store.id)

    const body = await request.json()
    const parsed = collectionSchema.safeParse(body)

    if (!parsed.success) {
      const msg = parsed.error.errors[0]?.message || 'Dados inválidos'
      return apiError('Dados inválidos: ' + msg, 400)
    }

    const { name, slug, description, image, title, subtitle, ctaText, isActive, productIds } = parsed.data

    // Verifica se o slug já existe para esta loja
    // NOTE: Use findFirst instead of findUnique because the custom ORM
    // doesn't support composite keys like storeId_slug
    const existingCollection = await db.collection.findFirst({
      where: { storeId: store.id, slug: slug }
    })

    if (existingCollection) {
      return apiError('Já existe uma coleção com este slug', 400)
    }

    // Criar a coleção SEM a relação products (custom ORM não suporta connect)
    const collection = await db.collection.create({
      data: {
        name,
        slug,
        description: description || undefined,
        image: image || undefined,
        title: title || undefined,
        subtitle: subtitle || undefined,
        ctaText: ctaText || undefined,
        isActive,
        storeId: store.id,
      }
    })

    // Vincular produtos via tabela _CollectionToProduct (raw SQL)
    if (productIds && productIds.length > 0) {
      await db.$queryRaw.unsafe(
        `INSERT INTO "_CollectionToProduct" ("A", "B") VALUES ${productIds.map((_, i) => `($${i*2+1}, $${i*2+2})`).join(', ')}`,
        productIds.flatMap(pid => [collection.id, pid])
      )
    }

    // Buscar a coleção com os produtos vinculados
    const result = await db.collection.findUnique({
      where: { id: collection.id },
      include: { _count: { select: { products: true } } }
    })

    console.log("POST Collections: Sucesso! Coleção criada.")
    return apiResponse(result || collection)

  } catch (error) {
    if (error instanceof z.ZodError) {
      return apiError('Dados inválidos: ' + error.errors[0].message, 400)
    }
    console.error('Create collection error:', error)
    return apiError('Erro ao criar coleção: ' + (error instanceof Error ? error.message : String(error)), 500)
  }
}
