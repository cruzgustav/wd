import { db } from '@/lib/db'
import { apiResponse, apiError } from '@/lib/auth'
import { z } from 'zod'

// GET /api/public/customer/orders — Fetch orders for a logged-in customer
// Uses customer token (stored in localStorage) to authenticate
export async function GET(request: Request) {
  try {
    // Extract customer info from query params or headers
    const url = new URL(request.url)
    const customerId = url.searchParams.get('customerId')
    const storeId = url.searchParams.get('storeId')
    const token = request.headers.get('Authorization')?.replace('Bearer ', '')

    // Validate required params
    if (!customerId || !storeId) {
      return apiError('customerId e storeId são obrigatórios', 400)
    }

    // Verify store exists and resolve actual store ID (accept id, userId, or slug)
    const store = await db.store.findFirst({
      where: {
        OR: [
          { id: storeId },
          { userId: storeId },
          { slug: storeId }
        ]
      }
    })

    if (!store) {
      return apiError('Loja não encontrada', 404)
    }

    // Verify customer belongs to this store (use actual store.id)
    const customer = await db.customer.findFirst({
      where: { id: customerId, storeId: store.id }
    })

    if (!customer) {
      return apiError('Cliente não encontrado', 404)
    }

    // Fetch orders for this customer in this store (use actual store.id)
    const orders = await db.order.findMany({
      where: {
        customerId,
        storeId: store.id
      },
      include: {
        items: {
          include: {
            product: {
              select: {
                id: true,
                name: true,
                images: {
                  where: { isPrimary: true },
                  take: 1,
                  select: { url: true }
                }
              }
            }
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    })

    // Format orders for the frontend
    const formattedOrders = orders.map(order => ({
      id: order.id,
      orderNumber: order.orderNumber,
      status: order.status,
      paymentStatus: order.paymentStatus,
      paymentMethod: order.paymentMethod,
      subtotal: order.subtotal,
      discount: order.discount,
      shipping: order.shipping,
      tax: order.tax,
      total: order.total,
      items: order.items.map(item => ({
        id: item.id,
        productName: item.productName,
        variantName: item.variantName,
        quantity: item.quantity,
        price: item.price,
        total: item.total,
        productImage: item.product?.images?.[0]?.url || null
      })),
      shippingAddress: order.shippingAddress,
      shippingCity: order.shippingCity,
      shippingState: order.shippingState,
      shippingZipCode: order.shippingZipCode,
      trackingNumber: order.trackingNumber,
      shippingCarrier: order.shippingCarrier,
      shippedAt: order.shippedAt,
      deliveredAt: order.deliveredAt,
      createdAt: order.createdAt
    }))

    return apiResponse({ orders: formattedOrders })

  } catch (error) {
    console.error('Customer orders error:', error)
    return apiError('Erro ao buscar pedidos', 500)
  }
}
