/**
 * Membership Management (会员管理) API Routes
 */
import { Router, type Request, type Response } from 'express'
import { z } from 'zod'

const router = Router()

// --- Enhanced Schemas ---

// Member Type Schema
const memberTypeSchema = z.object({
  name: z.string().min(2).max(100),
  level: z.number().int().positive(),
  price: z.number().min(0),
  durationDays: z.number().int().positive(),
  isActive: z.boolean().default(true),
  description: z.string().max(1000).optional(),
  features: z.array(z.string()).default([]),
  priority: z.number().int().default(1),
  color: z.string().optional(),
  icon: z.string().optional(),
})

const updateMemberTypeSchema = memberTypeSchema.partial()

// Member Subscription Schema
const memberSubscriptionSchema = z.object({
  userId: z.string(),
  memberTypeId: z.string(),
  startDate: z.string().datetime(),
  endDate: z.string().datetime(),
  status: z.enum(['active', 'expired', 'cancelled', 'trial']),
  paymentId: z.string().optional(),
  autoRenew: z.boolean().default(false),
  description: z.string().max(500).optional(),
})

const updateMemberSubscriptionSchema = memberSubscriptionSchema.partial()

// --- Enhanced Mock Data ---

// Member Types
let memberTypes: any[] = [
  {
    id: 'member_1',
    name: 'Free',
    level: 1,
    price: 0,
    durationDays: 0,
    isActive: true,
    description: 'Free membership with basic features',
    features: ['Basic content access', 'Limited AI features'],
    priority: 1,
    color: '#999999',
    icon: 'free',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: 'member_2',
    name: 'Premium',
    level: 2,
    price: 39.99,
    durationDays: 30,
    isActive: true,
    description: 'Premium membership with enhanced features',
    features: ['All content access', 'Full AI features', 'Ad-free experience', 'Exclusive content'],
    priority: 2,
    color: '#FFA500',
    icon: 'premium',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: 'member_3',
    name: 'VIP',
    level: 3,
    price: 99.99,
    durationDays: 365,
    isActive: true,
    description: 'VIP membership with all features',
    features: ['All Premium features', 'Priority support', 'Custom content', 'Family sharing'],
    priority: 3,
    color: '#FF0000',
    icon: 'vip',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  }
]

// Member Subscriptions
let memberSubscriptions: any[] = [
  {
    id: 'sub_1',
    userId: 'user_1',
    memberTypeId: 'member_2',
    startDate: new Date(Date.now() - 1000 * 60 * 60 * 24 * 15).toISOString(),
    endDate: new Date(Date.now() + 1000 * 60 * 60 * 24 * 15).toISOString(),
    status: 'active',
    paymentId: 'pay_123',
    autoRenew: true,
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 15).toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: 'sub_2',
    userId: 'user_2',
    memberTypeId: 'member_3',
    startDate: new Date(Date.now() - 1000 * 60 * 60 * 24 * 100).toISOString(),
    endDate: new Date(Date.now() + 1000 * 60 * 60 * 24 * 265).toISOString(),
    status: 'active',
    paymentId: 'pay_456',
    autoRenew: false,
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 100).toISOString(),
    updatedAt: new Date().toISOString()
  }
]

// --- Member Type Routes ---

/**
 * Get all member types
 * GET /api/membership/types
 */
router.get('/types', (req, res) => {
  try {
    const { isActive, search, sortBy = 'level', sortOrder = 'asc' } = req.query
    
    let filtered = [...memberTypes]
    
    // Apply filters
    if (isActive !== undefined) {
      filtered = filtered.filter(type => type.isActive === (isActive === 'true'))
    }
    if (search) {
      const searchTerm = String(search).toLowerCase()
      filtered = filtered.filter(type => 
        type.name.toLowerCase().includes(searchTerm) ||
        type.description?.toLowerCase().includes(searchTerm)
      )
    }
    
    // Sorting
    filtered.sort((a, b) => {
      const aVal = a[sortBy as keyof typeof a]
      const bVal = b[sortBy as keyof typeof b]
      
      if (typeof aVal === 'string' && typeof bVal === 'string') {
        return sortOrder === 'asc' ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal)
      } else if (typeof aVal === 'number' && typeof bVal === 'number') {
        return sortOrder === 'asc' ? aVal - bVal : bVal - aVal
      }
      return 0
    })
    
    res.json({ success: true, data: filtered })
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: String(error) })
  }
})

/**
 * Get member type by ID
 * GET /api/membership/types/:id
 */
router.get('/types/:id', (req, res) => {
  try {
    const type = memberTypes.find(t => t.id === req.params.id)
    if (!type) {
      return res.status(404).json({ success: false, message: 'Member type not found' })
    }
    res.json({ success: true, data: type })
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: String(error) })
  }
})

/**
 * Create member type
 * POST /api/membership/types
 */
router.post('/types', (req, res) => {
  try {
    const validation = memberTypeSchema.safeParse(req.body)
    if (!validation.success) {
      return res.status(400).json({ success: false, errors: validation.error.errors })
    }
    
    const newType = {
      id: `member_${Date.now()}`,
      ...validation.data,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }
    
    memberTypes.push(newType)
    res.status(201).json({ 
      success: true, 
      message: 'Member type created successfully',
      data: newType 
    })
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: String(error) })
  }
})

/**
 * Update member type
 * PUT /api/membership/types/:id
 */
router.put('/types/:id', (req, res) => {
  try {
    const validation = updateMemberTypeSchema.safeParse(req.body)
    if (!validation.success) {
      return res.status(400).json({ success: false, errors: validation.error.errors })
    }
    
    const index = memberTypes.findIndex(type => type.id === req.params.id)
    if (index === -1) {
      return res.status(404).json({ success: false, message: 'Member type not found' })
    }
    
    memberTypes[index] = {
      ...memberTypes[index],
      ...validation.data,
      updatedAt: new Date().toISOString()
    }
    
    res.json({ 
      success: true, 
      message: 'Member type updated successfully',
      data: memberTypes[index] 
    })
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: String(error) })
  }
})

/**
 * Delete member type
 * DELETE /api/membership/types/:id
 */
router.delete('/types/:id', (req, res) => {
  try {
    const index = memberTypes.findIndex(type => type.id === req.params.id)
    if (index === -1) {
      return res.status(404).json({ success: false, message: 'Member type not found' })
    }
    
    const deletedType = memberTypes[index]
    memberTypes.splice(index, 1)
    
    res.json({ 
      success: true, 
      message: 'Member type deleted successfully',
      data: { deletedId: req.params.id, deletedType } 
    })
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: String(error) })
  }
})

// --- Member Subscription Routes ---

/**
 * Get all member subscriptions
 * GET /api/membership/subscriptions
 */
router.get('/subscriptions', (req, res) => {
  try {
    const {
      userId,
      memberTypeId,
      status,
      autoRenew,
      startDateFrom,
      startDateTo,
      endDateFrom,
      endDateTo,
      page = 1,
      limit = 20,
      sortBy = 'startDate',
      sortOrder = 'desc'
    } = req.query
    
    let filtered = [...memberSubscriptions]
    
    // Apply filters
    if (userId) filtered = filtered.filter(sub => sub.userId === userId)
    if (memberTypeId) filtered = filtered.filter(sub => sub.memberTypeId === memberTypeId)
    if (status) filtered = filtered.filter(sub => sub.status === status)
    if (autoRenew !== undefined) filtered = filtered.filter(sub => sub.autoRenew === (autoRenew === 'true'))
    if (startDateFrom) {
      const from = new Date(startDateFrom as string)
      filtered = filtered.filter(sub => new Date(sub.startDate) >= from)
    }
    if (startDateTo) {
      const to = new Date(startDateTo as string)
      filtered = filtered.filter(sub => new Date(sub.startDate) <= to)
    }
    if (endDateFrom) {
      const from = new Date(endDateFrom as string)
      filtered = filtered.filter(sub => new Date(sub.endDate) >= from)
    }
    if (endDateTo) {
      const to = new Date(endDateTo as string)
      filtered = filtered.filter(sub => new Date(sub.endDate) <= to)
    }
    
    // Sorting
    filtered.sort((a, b) => {
      if (sortBy === 'startDate' || sortBy === 'endDate') {
        const aDate = new Date(a[sortBy as keyof typeof a] as string)
        const bDate = new Date(b[sortBy as keyof typeof b] as string)
        return sortOrder === 'asc' ? aDate.getTime() - bDate.getTime() : bDate.getTime() - aDate.getTime()
      }
      
      const aVal = a[sortBy as keyof typeof a]
      const bVal = b[sortBy as keyof typeof b]
      
      if (typeof aVal === 'string' && typeof bVal === 'string') {
        return sortOrder === 'asc' ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal)
      } else if (typeof aVal === 'number' && typeof bVal === 'number') {
        return sortOrder === 'asc' ? aVal - bVal : bVal - aVal
      }
      return 0
    })
    
    // Pagination
    const pageNum = Number(page)
    const limitNum = Number(limit)
    const start = (pageNum - 1) * limitNum
    const end = start + limitNum
    const paginated = filtered.slice(start, end)
    
    res.json({ 
      success: true, 
      data: {
        items: paginated,
        total: filtered.length,
        page: pageNum,
        limit: limitNum,
        pages: Math.ceil(filtered.length / limitNum)
      } 
    })
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: String(error) })
  }
})

/**
 * Get member subscription by ID
 * GET /api/membership/subscriptions/:id
 */
router.get('/subscriptions/:id', (req, res) => {
  try {
    const subscription = memberSubscriptions.find(sub => sub.id === req.params.id)
    if (!subscription) {
      return res.status(404).json({ success: false, message: 'Member subscription not found' })
    }
    res.json({ success: true, data: subscription })
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: String(error) })
  }
})

/**
 * Create member subscription
 * POST /api/membership/subscriptions
 */
router.post('/subscriptions', (req, res) => {
  try {
    const validation = memberSubscriptionSchema.safeParse(req.body)
    if (!validation.success) {
      return res.status(400).json({ success: false, errors: validation.error.errors })
    }
    
    const newSubscription = {
      id: `sub_${Date.now()}`,
      ...validation.data,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }
    
    memberSubscriptions.push(newSubscription)
    res.status(201).json({ 
      success: true, 
      message: 'Member subscription created successfully',
      data: newSubscription 
    })
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: String(error) })
  }
})

/**
 * Update member subscription
 * PUT /api/membership/subscriptions/:id
 */
router.put('/subscriptions/:id', (req, res) => {
  try {
    const validation = updateMemberSubscriptionSchema.safeParse(req.body)
    if (!validation.success) {
      return res.status(400).json({ success: false, errors: validation.error.errors })
    }
    
    const index = memberSubscriptions.findIndex(sub => sub.id === req.params.id)
    if (index === -1) {
      return res.status(404).json({ success: false, message: 'Member subscription not found' })
    }
    
    memberSubscriptions[index] = {
      ...memberSubscriptions[index],
      ...validation.data,
      updatedAt: new Date().toISOString()
    }
    
    res.json({ 
      success: true, 
      message: 'Member subscription updated successfully',
      data: memberSubscriptions[index] 
    })
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: String(error) })
  }
})

/**
 * Delete member subscription
 * DELETE /api/membership/subscriptions/:id
 */
router.delete('/subscriptions/:id', (req, res) => {
  try {
    const index = memberSubscriptions.findIndex(sub => sub.id === req.params.id)
    if (index === -1) {
      return res.status(404).json({ success: false, message: 'Member subscription not found' })
    }
    
    const deletedSubscription = memberSubscriptions[index]
    memberSubscriptions.splice(index, 1)
    
    res.json({ 
      success: true, 
      message: 'Member subscription deleted successfully',
      data: { deletedId: req.params.id, deletedSubscription } 
    })
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: String(error) })
  }
})

/**
 * Get user membership status
 * GET /api/membership/users/:userId/status
 */
router.get('/users/:userId/status', (req, res) => {
  try {
    const { userId } = req.params
    
    // Find active subscription for user
    const activeSubscription = memberSubscriptions.find(sub => 
      sub.userId === userId && 
      sub.status === 'active' && 
      new Date(sub.endDate) > new Date()
    )
    
    if (activeSubscription) {
      // Get member type details
      const memberType = memberTypes.find(type => type.id === activeSubscription.memberTypeId)
      
      res.json({ 
        success: true, 
        data: {
          hasActiveSubscription: true,
          subscription: activeSubscription,
          memberType
        } 
      })
    } else {
      // Get default free member type
      const freeMemberType = memberTypes.find(type => type.price === 0 && type.isActive)
      
      res.json({ 
        success: true, 
        data: {
          hasActiveSubscription: false,
          memberType: freeMemberType,
          message: 'User has no active subscription'
        } 
      })
    }
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: String(error) })
  }
})

export default router
