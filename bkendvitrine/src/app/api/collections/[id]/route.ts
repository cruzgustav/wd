
import { db } from '@/lib/db'
import { getUserFromRequest, apiResponse, apiError, unauthorizedError } from '@/lib/auth'
import { z } from 'zod'

const updateCollectionSchema = z.object({
  name: z.string().min(2).optional(),
  slug: z.string().optional(),
  description: z.string().optional().nullable(),
  image: z.string().optional().nullable(),   // Aceita caminhos relativos e null
  title: z.string().optional().nullable(),    // Título opcional do banner
  subtitle: z.string().optional().nullable(), // Subtítulo opcional do banner
  ctaText: z.string().optional().nullable(),  // Texto do botão CTA
  isActive: z.boolean().optional(),
  productIds: z.array(z.string()).optional(), // Lista de IDs para atualizar os produtos
})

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
    const parsed = updateCollectionSchema.safeParse(body)

    if (!parsed.success) {
      return apiError('Dados inválidos: ' + parsed.error.errors[0]?.message, 400)
    }

    const validatedData = parsed.data

    // Buscar a loja do utilizador
    const store = await db.store.findUnique({
      where: { userId: user.id }
    })

    if (!store) return apiError('Loja não encontrada', 404)

    // Garantir que a coleção pertence à loja do utilizador logado
    const collection = await db.collection.findFirst({
      where: { id, storeId: store.id }
    })

    if (!collection) return apiError('Coleção não encontrada ou sem permissão', 404)

    const { productIds, ...data } = validatedData

    // Atualizar a coleção (sem products: { set: ... })
    const updated = await db.collection.update({
      where: { id },
      data: {
        ...data,
        // Garantir que campos nullable sejam tratados corretamente
        description: data.description === null ? null : data.description,
        image: data.image === null ? null : data.image,
        title: data.title === null ? null : data.title,
        subtitle: data.subtitle === null ? null : data.subtitle,
        ctaText: data.ctaText === null ? null : data.ctaText,
      },
      include: {
        _count: { select: { products: true } }
      }
    })

    // Atualizar vinculação de produtos via raw SQL na tabela _CollectionToProduct
    if (productIds !== undefined) {
      // Primeiro remover todos os vínculos existentes
      await db.$queryRaw.unsafe(
        `DELETE FROM "_CollectionToProduct" WHERE "A" = $1`,
        [id]
      )

      // Depois inserir os novos vínculos
      if (productIds.length > 0) {
        await db.$queryRaw.unsafe(
          `INSERT INTO "_CollectionToProduct" ("A", "B") VALUES ${productIds.map((_, i) => `($${i*2+1}, $${i*2+2})`).join(', ')}`,
          productIds.flatMap(pid => [id, pid])
        )
      }
    }

    // Buscar resultado atualizado com contagem
    const finalResult = await db.collection.findUnique({
      where: { id },
      include: { _count: { select: { products: true } } }
    })

    return apiResponse(finalResult || updated)
  } catch (error) {
    if (error instanceof z.ZodError) return apiError('Dados inválidos', 400)
    console.error('Update collection error:', error)
    return apiError('Erro ao atualizar coleção: ' + (error instanceof Error ? error.message : String(error)), 500)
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

    // Buscar a loja do utilizador
    const store = await db.store.findUnique({
      where: { userId: user.id }
    })

    if (!store) return apiError('Loja não encontrada', 404)

    // Apenas apaga se a coleção for do utilizador (lookup direto por storeId)
    const collection = await db.collection.findFirst({
      where: { id, storeId: store.id }
    })

    if (!collection) return apiError('Coleção não encontrada', 404)

    // Remover vínculos de produtos primeiro
    await db.$queryRaw.unsafe(
      `DELETE FROM "_CollectionToProduct" WHERE "A" = $1`,
      [id]
    )

    // Depois deletar a coleção
    await db.collection.delete({
      where: { id }
    })

    return apiResponse({ message: 'Coleção eliminada com sucesso' })
  } catch (error) {
    console.error('Delete collection error:', error)
    return apiError('Erro ao eliminar coleção: ' + (error instanceof Error ? error.message : String(error)), 500)
  }
}
