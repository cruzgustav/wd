
import { db } from '@/lib/db'
import { getUserFromRequest, apiResponse, apiError, unauthorizedError } from '@/lib/auth'
import { z } from 'zod'

// Schema para validar a criação/edição de coleções
const collectionSchema = z.object({
  name: z.string().min(2, 'O nome deve ter pelo menos 2 caracteres'),
  slug: z.string().min(2, 'O slug é obrigatório'),
  description: z.string().optional().nullable(),
  image: z.string().optional().nullable(), // Aceita caminhos relativos, não exige URL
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
        _count: {
          select: { products: true }
        }
      },
      orderBy: { createdAt: 'desc' }
    })

    // Para cada coleção, buscar os produtos vinculados via tabela junction
    // O _count acima conta produtos com mesmo storeId (incorreto), vamos corrigir
    const collectionsWithProducts = await Promise.all(
      collections.map(async (col: any) => {
        try {
          // Buscar IDs dos produtos vinculados via tabela junction _CollectionToProduct
          const junctionRows = await db.$queryRaw.unsafe(
            `SELECT "B" as "productId" FROM "_CollectionToProduct" WHERE "A" = $1`,
            [col.id]
          )
          const productIds = junctionRows.map((r: any) => r.productId)

          return {
            ...col,
            _count: { products: productIds.length },
            productIds, // Útil para o frontend saber quais estão vinculados
          }
        } catch {
          // Se a tabela junction não existir ainda, retorna sem produtos
          return {
            ...col,
            _count: { products: 0 },
            productIds: [],
          }
        }
      })
    )

    return apiResponse(collectionsWithProducts)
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

    const store = await db.store.findUnique({
      where: { userId: user.id }
    })

    if (!store) return apiError('Loja não encontrada', 404)

    const body = await request.json()
    const { name, slug, description, image, isActive, productIds } = collectionSchema.parse(body)

    // Verifica se o slug já existe para esta loja
    const existingCollection = await db.collection.findUnique({
      where: {
        storeId_slug: {
          storeId: store.id,
          slug: slug
        }
      }
    })

    if (existingCollection) {
      return apiError('Já existe uma coleção com este slug', 400)
    }

    // Limpar campos null/undefined antes de criar
    const cleanData: Record<string, any> = {
      name,
      slug,
      storeId: store.id,
      isActive: isActive ?? true,
    }
    if (description) cleanData.description = description
    if (image) cleanData.image = image

    // Criar a coleção SEM a relação de produtos (sintaxe Prisma não funciona no db.ts)
    const collection = await db.collection.create({
      data: cleanData,
    })

    // Conectar produtos via tabela junction _CollectionToProduct usando SQL direto
    if (productIds && productIds.length > 0) {
      for (const productId of productIds) {
        try {
          await db.$queryRaw.unsafe(
            `INSERT INTO "_CollectionToProduct" ("A", "B") VALUES ($1, $2) ON CONFLICT DO NOTHING`,
            [collection.id, productId]
          )
        } catch (junctionErr: any) {
          console.error('Failed to insert junction row:', junctionErr.message)
        }
      }
    }

    // Buscar a coleção com os produtos para retornar
    let linkedProducts: any[] = []
    try {
      const junctionRows = await db.$queryRaw.unsafe(
        `SELECT "B" as "productId" FROM "_CollectionToProduct" WHERE "A" = $1`,
        [collection.id]
      )
      const linkedIds = junctionRows.map((r: any) => r.productId)
      if (linkedIds.length > 0) {
        linkedProducts = await db.product.findMany({
          where: { id: { in: linkedIds } }
        })
      }
    } catch {}

    return apiResponse({
      ...collection,
      products: linkedProducts,
    })

  } catch (error) {
    if (error instanceof z.ZodError) {
      return apiError('Dados inválidos: ' + error.errors[0].message, 400)
    }
    console.error('Create collection error:', error)
    return apiError('Erro ao criar coleção', 500)
  }
}
