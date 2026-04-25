
import { db } from '@/lib/db'
import { getUserFromRequest, apiResponse, apiError, unauthorizedError } from '@/lib/auth'
import { z } from 'zod'

const updateCollectionSchema = z.object({
  name: z.string().min(2).optional(),
  slug: z.string().optional(),
  description: z.string().optional().nullable(),
  image: z.string().optional().nullable(), // Aceita caminhos relativos
  isActive: z.boolean().optional(),
  productIds: z.array(z.string()).optional(), // Lista de IDs para atualizar os produtos
})

// GET: Buscar uma coleção específica com seus produtos
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getUserFromRequest(request as any)
    if (!user) return unauthorizedError()

    const { id } = await params

    // Buscar a store do utilizador
    const store = await db.store.findUnique({
      where: { userId: user.id }
    })
    if (!store) return apiError('Loja não encontrada', 404)

    // Buscar a coleção pertencente à store
    const collection = await db.collection.findFirst({
      where: { id, storeId: store.id }
    })
    if (!collection) return apiError('Coleção não encontrada', 404)

    // Buscar produtos vinculados via tabela junction
    let products: any[] = []
    try {
      const junctionRows = await db.$queryRaw.unsafe(
        `SELECT "B" as "productId" FROM "_CollectionToProduct" WHERE "A" = $1`,
        [id]
      )
      const productIds = junctionRows.map((r: any) => r.productId)
      if (productIds.length > 0) {
        products = await db.product.findMany({
          where: { id: { in: productIds } }
        })
      }
    } catch {}

    return apiResponse({
      ...collection,
      products,
      _count: { products: products.length }
    })
  } catch (error) {
    console.error('Get collection error:', error)
    return apiError('Erro ao buscar coleção', 500)
  }
}

// PUT: Editar uma coleção específica
export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getUserFromRequest(request as any)
    if (!user) return unauthorizedError()

    const { id } = await params
    const body = await request.json()
    const validatedData = updateCollectionSchema.parse(body)

    // Buscar a store do utilizador primeiro (não podemos usar nested where com db.ts)
    const store = await db.store.findUnique({
      where: { userId: user.id }
    })
    if (!store) return apiError('Loja não encontrada', 404)

    // Garantir que a coleção pertence à loja do utilizador
    const collection = await db.collection.findFirst({
      where: { id, storeId: store.id }
    })

    if (!collection) return apiError('Coleção não encontrada ou sem permissão', 404)

    const { productIds, ...data } = validatedData

    // Limpar campos null/undefined antes de atualizar
    const cleanData: Record<string, any> = {}
    for (const [key, value] of Object.entries(data)) {
      if (value !== undefined) cleanData[key] = value
    }

    const updated = await db.collection.update({
      where: { id },
      data: cleanData,
      include: {
        _count: { select: { products: true } }
      }
    })

    // Atualizar produtos vinculados via tabela junction (substituir todos)
    if (productIds !== undefined) {
      try {
        // Deletar todas as ligações existentes
        await db.$queryRaw.unsafe(
          `DELETE FROM "_CollectionToProduct" WHERE "A" = $1`,
          [id]
        )

        // Inserir novas ligações
        for (const productId of productIds) {
          await db.$queryRaw.unsafe(
            `INSERT INTO "_CollectionToProduct" ("A", "B") VALUES ($1, $2) ON CONFLICT DO NOTHING`,
            [id, productId]
          )
        }
      } catch (junctionErr: any) {
        console.error('Failed to update junction rows:', junctionErr.message)
      }
    }

    // Buscar produtos vinculados atualizados
    let linkedProducts: any[] = []
    try {
      const junctionRows = await db.$queryRaw.unsafe(
        `SELECT "B" as "productId" FROM "_CollectionToProduct" WHERE "A" = $1`,
        [id]
      )
      const linkedIds = junctionRows.map((r: any) => r.productId)
      if (linkedIds.length > 0) {
        linkedProducts = await db.product.findMany({
          where: { id: { in: linkedIds } }
        })
      }
    } catch {}

    return apiResponse({
      ...updated,
      products: linkedProducts,
      _count: { products: linkedProducts.length }
    })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return apiError('Dados inválidos: ' + error.errors[0].message, 400)
    }
    console.error('Update collection error:', error)
    return apiError('Erro ao atualizar coleção', 500)
  }
}

// DELETE: Remover uma coleção
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getUserFromRequest(request as any)
    if (!user) return unauthorizedError()

    const { id } = await params

    // Buscar a store do utilizador primeiro
    const store = await db.store.findUnique({
      where: { userId: user.id }
    })
    if (!store) return apiError('Loja não encontrada', 404)

    // Apenas apaga se a coleção for do utilizador
    const collection = await db.collection.findFirst({
      where: { id, storeId: store.id }
    })

    if (!collection) return apiError('Coleção não encontrada', 404)

    // Deletar ligações na tabela junction primeiro
    try {
      await db.$queryRaw.unsafe(
        `DELETE FROM "_CollectionToProduct" WHERE "A" = $1`,
        [id]
      )
    } catch {}

    await db.collection.delete({
      where: { id }
    })

    return apiResponse({ message: 'Coleção eliminada com sucesso' })
  } catch (error) {
    console.error('Delete collection error:', error)
    return apiError('Erro ao eliminar coleção', 500)
  }
}
