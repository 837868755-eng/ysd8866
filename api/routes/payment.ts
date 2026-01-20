/**
 * Payment API Routes
 * Handle WeChat Pay, Alipay, and other payment methods
 */
import { Router, type Request, type Response } from 'express'
import { z } from 'zod'

const router = Router()

// Schemas for validation
const paymentSchema = z.object({
  userId: z.string(),
  amount: z.number().positive(),
  currency: z.string().default('CNY'),
  description: z.string().min(1).max(200),
  paymentMethod: z.enum(['wechat', 'alipay']),
  orderType: z.enum(['vip_unlock', 'points_purchase', 'course_purchase']),
  metadata: z.object({}).optional(),
})

const orderSchema = z.object({
  userId: z.string(),
  items: z.array(z.object({
    id: z.string(),
    name: z.string(),
    price: z.number().positive(),
    quantity: z.number().int().positive(),
    type: z.enum(['vip_grade', 'points', 'course'])
  })),
  paymentMethod: z.enum(['wechat', 'alipay']),
})

// Mock data
let paymentRecords = [
  {
    id: '1',
    userId: '1',
    orderId: 'ORD202401001',
    amount: 99.00,
    currency: 'CNY',
    description: '解锁VIP课程 - 小学同步P1A',
    paymentMethod: 'wechat',
    orderType: 'vip_unlock',
    status: 'completed',
    transactionId: 'WX202401001',
    createdAt: '2024-01-15 10:30:00',
    completedAt: '2024-01-15 10:32:00'
  }
]

let orders: Array<{
  id: string
  userId: string
  items: Array<{
    id: string
    name: string
    price: number
    quantity: number
    type: string
  }>
  totalAmount: number
  paymentMethod: string
  status: string
  createdAt: string
  completedAt: string | null
}> = [
  {
    id: 'ORD202401001',
    userId: '1',
    items: [
      {
        id: 'vip_p1a',
        name: '小学同步P1A VIP解锁',
        price: 99.00,
        quantity: 1,
        type: 'vip_grade' as const
      }
    ],
    totalAmount: 99.00,
    paymentMethod: 'wechat',
    status: 'completed',
    createdAt: '2024-01-15 10:30:00',
    completedAt: '2024-01-15 10:32:00'
  }
]

/**
 * Create payment order
 * POST /api/payment/create
 */
router.post('/create', async (req: Request, res: Response): Promise<void> => {
  try {
    const validation = orderSchema.safeParse(req.body)
    
    if (!validation.success) {
      res.status(400).json({
        success: false,
        message: 'Validation error',
        errors: validation.error.errors
      })
      return
    }

    const { userId, items, paymentMethod } = validation.data
    
    // Calculate total amount
    const totalAmount = items.reduce((sum, item) => sum + (item.price * item.quantity), 0)
    
    // Generate order ID
    const orderId = `ORD${Date.now()}`
    
    // Create order
    const newOrder = {
      id: orderId,
      userId,
      items: items.map(item => ({
        id: item.id,
        name: item.name,
        price: item.price,
        quantity: item.quantity,
        type: item.type
      })),
      totalAmount,
      paymentMethod,
      status: 'pending',
      createdAt: new Date().toISOString(),
      completedAt: null
    }
    
    orders.push(newOrder)
    
    // Mock payment processing
    const paymentResult = await processPayment({
      orderId,
      amount: totalAmount,
      paymentMethod,
      description: items.map(item => item.name).join(', ')
    })
    
    res.json({
      success: true,
      message: 'Payment order created',
      data: {
        orderId,
        paymentUrl: paymentResult.paymentUrl,
        qrCode: paymentResult.qrCode,
        expiresIn: 300 // 5 minutes
      }
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error'
    })
  }
})

/**
 * Process payment (mock function)
 */
async function processPayment(paymentData: {
  orderId: string
  amount: number
  paymentMethod: string
  description: string
}): Promise<any> {
  // Mock payment processing
  return {
    success: true,
    paymentUrl: `https://mock-payment.com/pay/${paymentData.orderId}`,
    qrCode: `mock_qr_code_${paymentData.orderId}`,
    transactionId: `TXN${Date.now()}`
  }
}

/**
 * Payment callback/webhook
 * POST /api/payment/callback
 */
router.post('/callback', async (req: Request, res: Response): Promise<void> => {
  try {
    const { orderId, transactionId, status, paymentMethod } = req.body
    
    if (!orderId || !transactionId || !status) {
      res.status(400).json({
        success: false,
        message: 'Missing required parameters'
      })
      return
    }
    
    const orderIndex = orders.findIndex(o => o.id === orderId)
    if (orderIndex === -1) {
      res.status(404).json({
        success: false,
        message: 'Order not found'
      })
      return
    }
    
    // Update order status
    orders[orderIndex].status = status
    if (status === 'completed') {
      orders[orderIndex].completedAt = new Date().toISOString()
      
      // Process order items (unlock VIP, add points, etc.)
      await processOrderItems(orders[orderIndex])
    }
    
    // Create payment record
    const paymentRecord = {
      id: String(paymentRecords.length + 1),
      userId: orders[orderIndex].userId,
      orderId,
      amount: orders[orderIndex].totalAmount,
      currency: 'CNY',
      description: orders[orderIndex].items.map(item => item.name).join(', '),
      paymentMethod,
      orderType: getOrderType(orders[orderIndex].items),
      status,
      transactionId,
      createdAt: orders[orderIndex].createdAt,
      completedAt: status === 'completed' ? new Date().toISOString() : null
    }
    
    paymentRecords.push(paymentRecord)
    
    res.json({
      success: true,
      message: 'Payment callback processed successfully'
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error'
    })
  }
})

/**
 * Process order items after successful payment
 */
async function processOrderItems(order: any): Promise<void> {
  for (const item of order.items) {
    switch (item.type) {
      case 'vip_grade':
        // Unlock VIP grade for user
        // This would typically call the VIP service
        console.log(`Unlocking VIP grade ${item.id} for user ${order.userId}`)
        break
      case 'points':
        // Add points to user account
        // This would typically call the points service
        console.log(`Adding ${item.quantity} points to user ${order.userId}`)
        break
      case 'course':
        // Grant course access to user
        console.log(`Granting course access ${item.id} to user ${order.userId}`)
        break
    }
  }
}

/**
 * Get order type from items
 */
function getOrderType(items: any[]): string {
  if (items.every(item => item.type === 'vip_grade')) {
    return 'vip_unlock'
  } else if (items.every(item => item.type === 'points')) {
    return 'points_purchase'
  } else if (items.every(item => item.type === 'course')) {
    return 'course_purchase'
  }
  return 'mixed'
}

/**
 * Get payment records for user
 * GET /api/payment/records/:userId
 */
router.get('/records/:userId', async (req: Request, res: Response): Promise<void> => {
  try {
    const { userId } = req.params
    const { page = 1, limit = 10, status } = req.query
    const pageNum = Number(page)
    const limitNum = Number(limit)
    
    let filteredRecords = paymentRecords.filter(record => record.userId === userId)
    
    if (status) {
      filteredRecords = filteredRecords.filter(record => record.status === status)
    }
    
    const startIndex = (pageNum - 1) * limitNum
    const endIndex = startIndex + limitNum
    const paginatedRecords = filteredRecords.slice(startIndex, endIndex)
    
    const totalSpent = filteredRecords
      .filter(record => record.status === 'completed')
      .reduce((sum, record) => sum + record.amount, 0)
    
    res.json({
      success: true,
      data: {
        records: paginatedRecords,
        statistics: {
          totalSpent,
          totalRecords: filteredRecords.length,
          completedRecords: filteredRecords.filter(r => r.status === 'completed').length
        },
        pagination: {
          page: pageNum,
          limit: limitNum,
          total: filteredRecords.length,
          pages: Math.ceil(filteredRecords.length / limitNum)
        }
      }
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error'
    })
  }
})

/**
 * Get order details
 * GET /api/payment/order/:orderId
 */
router.get('/order/:orderId', async (req: Request, res: Response): Promise<void> => {
  try {
    const { orderId } = req.params
    const order = orders.find(o => o.id === orderId)
    
    if (!order) {
      res.status(404).json({
        success: false,
        message: 'Order not found'
      })
      return
    }
    
    const paymentRecord = paymentRecords.find(p => p.orderId === orderId)
    
    res.json({
      success: true,
      data: {
        order,
        payment: paymentRecord
      }
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error'
    })
  }
})

/**
 * Get payment statistics (admin)
 * GET /api/payment/stats
 */
router.get('/stats', async (req: Request, res: Response): Promise<void> => {
  try {
    const completedPayments = paymentRecords.filter(p => p.status === 'completed')
    
    const stats = {
      totalRevenue: completedPayments.reduce((sum, p) => sum + p.amount, 0),
      totalOrders: paymentRecords.length,
      completedOrders: completedPayments.length,
      pendingOrders: paymentRecords.filter(p => p.status === 'pending').length,
      failedOrders: paymentRecords.filter(p => p.status === 'failed').length,
      revenueByMethod: {
        wechat: completedPayments.filter(p => p.paymentMethod === 'wechat').reduce((sum, p) => sum + p.amount, 0),
        alipay: completedPayments.filter(p => p.paymentMethod === 'alipay').reduce((sum, p) => sum + p.amount, 0)
      },
      revenueByType: {
        vip_unlock: completedPayments.filter(p => p.orderType === 'vip_unlock').reduce((sum, p) => sum + p.amount, 0),
        points_purchase: completedPayments.filter(p => p.orderType === 'points_purchase').reduce((sum, p) => sum + p.amount, 0),
        course_purchase: completedPayments.filter(p => p.orderType === 'course_purchase').reduce((sum, p) => sum + p.amount, 0)
      }
    }
    
    res.json({
      success: true,
      data: stats
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error'
    })
  }
})

export default router