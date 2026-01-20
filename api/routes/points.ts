/**
 * Points Management (积分管理) API Routes
 * Comprehensive system for point rewards, redemption, and history tracking
 */
import { Router, type Request, type Response } from 'express'
import { z } from 'zod'

const router = Router()

// --- Enhanced Schemas ---

// Points Reward Rule Schema
const pointsRuleSchema = z.object({
  name: z.string().min(2).max(100),
  activityType: z.string().min(1), // e.g., "listen", "read", "dialogue", "quiz", "ai_companion"
  activitySubType: z.string().optional(), // More specific activity type
  rewardType: z.enum(['fixed', 'range', 'percentage']).default('fixed'),
  rewardValue: z.number().int().nonnegative(), // Fixed points or base value for range/percentage
  minValue: z.number().int().nonnegative().optional(), // Minimum value for range
  maxValue: z.number().int().nonnegative().optional(), // Maximum value for range
  percentage: z.number().min(0).max(100).optional(), // Percentage for percentage-based rewards
  isActive: z.boolean().default(true),
  isVipOnly: z.boolean().default(false), // VIP-only reward
  dailyLimit: z.number().int().nonnegative().optional(), // Daily limit per user
  weeklyLimit: z.number().int().nonnegative().optional(), // Weekly limit per user
  monthlyLimit: z.number().int().nonnegative().optional(), // Monthly limit per user
  orderIndex: z.number().int().default(0),
  description: z.string().max(500).optional(),
})

const updatePointsRuleSchema = pointsRuleSchema.partial()
const batchPointsRuleSchema = z.array(pointsRuleSchema)

// Points Transaction Schema
const pointsTransactionSchema = z.object({
  userId: z.string(),
  activityType: z.string(),
  activityId: z.string().optional(), // Reference to specific activity
  points: z.number().int(), // Positive for rewards, negative for redemption
  transactionType: z.enum(['reward', 'redemption', 'adjustment']),
  reason: z.string().max(200).optional(),
  metadata: z.record(z.any()).optional(), // Additional data
})

// Points Redemption Item Schema
const pointsRedemptionItemSchema = z.object({
  name: z.string().min(2).max(100),
  description: z.string().max(500).optional(),
  pointsCost: z.number().int().positive(),
  quantity: z.number().int().positive().default(1),
  isActive: z.boolean().default(true),
  isVipOnly: z.boolean().default(false),
  category: z.string().optional(),
  imageUrl: z.string().url().optional(),
  expirationDate: z.string().optional(), // ISO date string
  orderIndex: z.number().int().default(0),
})

const updatePointsRedemptionItemSchema = pointsRedemptionItemSchema.partial()
const batchPointsRedemptionItemSchema = z.array(pointsRedemptionItemSchema)

// --- Enhanced Mock Data ---

// User points balances
let userPoints: Record<string, { balance: number; updatedAt: string }> = {
  'user_1': { balance: 1500, updatedAt: new Date().toISOString() },
  'user_2': { balance: 2300, updatedAt: new Date().toISOString() },
  'user_3': { balance: 500, updatedAt: new Date().toISOString() }
}

// Points rules
let pointsRules: any[] = [
  {
    id: 'rule_1',
    name: 'Listen to Video/Audio',
    activityType: 'listen',
    rewardType: 'fixed',
    rewardValue: 10,
    isActive: true,
    dailyLimit: 50,
    description: 'Earn points for listening to ear grinding content',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: 'rule_2',
    name: 'Read Passage',
    activityType: 'read',
    rewardType: 'fixed',
    rewardValue: 15,
    isActive: true,
    dailyLimit: 40,
    description: 'Earn points for reading passages',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: 'rule_3',
    name: 'Complete Dialogue',
    activityType: 'dialogue',
    rewardType: 'fixed',
    rewardValue: 20,
    isActive: true,
    dailyLimit: 30,
    description: 'Earn points for completing dialogues',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: 'rule_4',
    name: 'AI Companion Q&A',
    activityType: 'ai_companion',
    rewardType: 'fixed',
    rewardValue: 25,
    isActive: true,
    dailyLimit: 25,
    description: 'Earn points for interacting with AI companion',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  }
]

// Points transactions history
let pointsTransactions: any[] = [
  {
    id: 'trans_1',
    userId: 'user_1',
    activityType: 'listen',
    points: 10,
    transactionType: 'reward',
    reason: 'Listened to Happy Birthday Song',
    metadata: { contentId: 'ear_1' },
    createdAt: new Date(Date.now() - 3600000).toISOString()
  },
  {
    id: 'trans_2',
    userId: 'user_1',
    activityType: 'read',
    points: 15,
    transactionType: 'reward',
    reason: 'Read Unit 1 Hello',
    metadata: { contentId: 'sync_1' },
    createdAt: new Date(Date.now() - 7200000).toISOString()
  }
]

// Points redemption items
let pointsRedemptionItems: any[] = [
  {
    id: 'redeem_1',
    name: 'VIP Access (1 Month)',
    description: '1 month of VIP access with premium content',
    pointsCost: 500,
    quantity: 100,
    isActive: true,
    isVipOnly: false,
    category: 'membership',
    orderIndex: 1,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: 'redeem_2',
    name: 'Custom Avatar Frame',
    description: 'Exclusive avatar frame for your profile',
    pointsCost: 300,
    quantity: 200,
    isActive: true,
    isVipOnly: true,
    category: 'cosmetic',
    orderIndex: 2,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  }
]

// --- Helper Functions ---

// Calculate points based on activity and rules
const calculatePoints = (activityType: string, activityData: any): number => {
  // Find matching active rules for this activity type
  const matchingRules = pointsRules.filter(rule => 
    rule.isActive && rule.activityType === activityType
  )
  
  if (matchingRules.length === 0) return 0
  
  // For simplicity, use the first matching rule
  const rule = matchingRules[0]
  
  let points = 0
  
  switch (rule.rewardType) {
    case 'fixed':
      points = rule.rewardValue
      break
    case 'range':
      // Calculate based on range (e.g., points based on duration, score, etc.)
      points = rule.rewardValue
      if (rule.minValue && activityData.value < rule.minValue) points = rule.rewardValue
      if (rule.maxValue && activityData.value > rule.maxValue) points = rule.rewardValue
      break
    case 'percentage':
      // Calculate based on percentage (e.g., percentage of score)
      if (rule.percentage && activityData.baseValue) {
        points = Math.round((activityData.baseValue * rule.percentage) / 100)
      }
      break
  }
  
  return Math.max(0, points)
}

// Check if user has exceeded daily/weekly/monthly limits for an activity
const checkLimits = (userId: string, activityType: string, pointsToAdd: number): boolean => {
  // Implementation would check user's recent transactions for limits
  // For now, we'll return true (no limit exceeded)
  return true
}

// --- Points Rules Routes ---

/**
 * Get points rules with comprehensive filtering
 * GET /api/points/rules
 */
router.get('/rules', (req, res) => {
  try {
    const {
      activityType,
      isActive,
      isVipOnly,
      search,
      page = 1,
      limit = 20,
      sortBy = 'orderIndex',
      sortOrder = 'asc'
    } = req.query
    
    let filtered = [...pointsRules]
    
    // Apply filters
    if (activityType) filtered = filtered.filter(rule => rule.activityType === activityType)
    if (isActive !== undefined) filtered = filtered.filter(rule => rule.isActive === (isActive === 'true'))
    if (isVipOnly !== undefined) filtered = filtered.filter(rule => rule.isVipOnly === (isVipOnly === 'true'))
    
    // Search functionality
    if (search) {
      const searchTerm = String(search).toLowerCase()
      filtered = filtered.filter(rule => 
        rule.name.toLowerCase().includes(searchTerm) ||
        rule.activityType.toLowerCase().includes(searchTerm) ||
        rule.description?.toLowerCase().includes(searchTerm)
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
 * Get single points rule by ID
 * GET /api/points/rules/:id
 */
router.get('/rules/:id', (req, res) => {
  try {
    const rule = pointsRules.find(r => r.id === req.params.id)
    if (!rule) {
      return res.status(404).json({ success: false, message: 'Rule not found' })
    }
    res.json({ success: true, data: rule })
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: String(error) })
  }
})

/**
 * Create single or multiple points rules
 * POST /api/points/rules
 */
router.post('/rules', (req, res) => {
  try {
    const isBatch = Array.isArray(req.body)
    
    if (isBatch) {
      const validation = batchPointsRuleSchema.safeParse(req.body)
      if (!validation.success) {
        return res.status(400).json({ success: false, errors: validation.error.errors })
      }
      
      const newRules = validation.data.map((rule, index) => ({
        id: `rule_${Date.now()}_${index}`,
        ...rule,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }))
      
      pointsRules.push(...newRules)
      res.status(201).json({ 
        success: true, 
        message: `Successfully created ${newRules.length} rules`,
        data: newRules 
      })
    } else {
      const validation = pointsRuleSchema.safeParse(req.body)
      if (!validation.success) {
        return res.status(400).json({ success: false, errors: validation.error.errors })
      }
      
      const newRule = {
        id: `rule_${Date.now()}`,
        ...validation.data,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }
      
      pointsRules.push(newRule)
      res.status(201).json({ 
        success: true, 
        message: 'Rule created successfully',
        data: newRule 
      })
    }
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: String(error) })
  }
})

/**
 * Update points rule
 * PUT /api/points/rules/:id
 */
router.put('/rules/:id', (req, res) => {
  try {
    const validation = updatePointsRuleSchema.safeParse(req.body)
    if (!validation.success) {
      return res.status(400).json({ success: false, errors: validation.error.errors })
    }
    
    const index = pointsRules.findIndex(rule => rule.id === req.params.id)
    if (index === -1) {
      return res.status(404).json({ success: false, message: 'Rule not found' })
    }
    
    pointsRules[index] = {
      ...pointsRules[index],
      ...validation.data,
      updatedAt: new Date().toISOString()
    }
    
    res.json({ 
      success: true, 
      message: 'Rule updated successfully',
      data: pointsRules[index] 
    })
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: String(error) })
  }
})

/**
 * Delete points rule
 * DELETE /api/points/rules/:id
 */
router.delete('/rules/:id', (req, res) => {
  try {
    const index = pointsRules.findIndex(rule => rule.id === req.params.id)
    if (index === -1) {
      return res.status(404).json({ success: false, message: 'Rule not found' })
    }
    
    const deletedRule = pointsRules[index]
    pointsRules.splice(index, 1)
    
    res.json({ 
      success: true, 
      message: 'Rule deleted successfully',
      data: { deletedId: req.params.id, deletedRule } 
    })
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: String(error) })
  }
})

/**
 * Batch delete points rules
 * DELETE /api/points/rules/batch
 */
router.delete('/rules/batch', (req, res) => {
  try {
    const { ids } = req.body
    if (!Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({ success: false, message: 'Invalid ids array' })
    }
    
    const deletedIds: string[] = []
    pointsRules = pointsRules.filter(rule => {
      if (ids.includes(rule.id)) {
        deletedIds.push(rule.id)
        return false
      }
      return true
    })
    
    res.json({ 
      success: true, 
      message: `Successfully deleted ${deletedIds.length} rules`,
      data: { deletedIds } 
    })
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: String(error) })
  }
})

// --- User Points Routes ---

/**
 * Get user points balance
 * GET /api/points/users/:userId/balance
 */
router.get('/users/:userId/balance', (req, res) => {
  try {
    const { userId } = req.params
    const userPoint = userPoints[userId] || { balance: 0, updatedAt: new Date().toISOString() }
    
    res.json({ 
      success: true, 
      data: {
        userId,
        balance: userPoint.balance,
        updatedAt: userPoint.updatedAt
      } 
    })
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: String(error) })
  }
})

/**
 * Add points to user
 * POST /api/points/users/:userId/add
 */
router.post('/users/:userId/add', (req, res) => {
  try {
    const { userId } = req.params
    const validation = z.object({
      activityType: z.string(),
      activityId: z.string().optional(),
      points: z.number().int().positive().optional(), // Optional - if not provided, calculate based on rules
      reason: z.string().max(200).optional(),
      metadata: z.record(z.any()).optional()
    }).safeParse(req.body)
    
    if (!validation.success) {
      return res.status(400).json({ success: false, errors: validation.error.errors })
    }
    
    const { activityType, activityId, points: requestedPoints, reason, metadata } = validation.data
    
    // Calculate points based on rules if not provided
    let pointsToAdd = requestedPoints || calculatePoints(activityType, metadata || {})
    
    // Check limits
    if (!checkLimits(userId, activityType, pointsToAdd)) {
      return res.status(400).json({ 
        success: false, 
        message: 'Daily/weekly/monthly limit exceeded for this activity' 
      })
    }
    
    // Update user balance
    if (!userPoints[userId]) {
      userPoints[userId] = { balance: 0, updatedAt: new Date().toISOString() }
    }
    
    userPoints[userId].balance += pointsToAdd
    userPoints[userId].updatedAt = new Date().toISOString()
    
    // Create transaction record
    const transaction = {
      id: `trans_${Date.now()}`,
      userId,
      activityType,
      activityId,
      points: pointsToAdd,
      transactionType: 'reward',
      reason: reason || `Earned points for ${activityType}`,
      metadata,
      createdAt: new Date().toISOString()
    }
    
    pointsTransactions.push(transaction)
    
    res.json({ 
      success: true, 
      message: `${pointsToAdd} points added successfully`,
      data: {
        transaction,
        newBalance: userPoints[userId].balance
      } 
    })
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: String(error) })
  }
})

/**
 * Deduct points from user
 * POST /api/points/users/:userId/deduct
 */
router.post('/users/:userId/deduct', (req, res) => {
  try {
    const { userId } = req.params
    const validation = z.object({
      points: z.number().int().positive(),
      reason: z.string().max(200),
      metadata: z.record(z.any()).optional()
    }).safeParse(req.body)
    
    if (!validation.success) {
      return res.status(400).json({ success: false, errors: validation.error.errors })
    }
    
    const { points: pointsToDeduct, reason, metadata } = validation.data
    
    // Check if user has enough points
    if (!userPoints[userId] || userPoints[userId].balance < pointsToDeduct) {
      return res.status(400).json({ success: false, message: 'Insufficient points' })
    }
    
    // Update user balance
    userPoints[userId].balance -= pointsToDeduct
    userPoints[userId].updatedAt = new Date().toISOString()
    
    // Create transaction record
    const transaction = {
      id: `trans_${Date.now()}`,
      userId,
      activityType: 'redemption',
      points: -pointsToDeduct,
      transactionType: 'redemption',
      reason,
      metadata,
      createdAt: new Date().toISOString()
    }
    
    pointsTransactions.push(transaction)
    
    res.json({ 
      success: true, 
      message: `${pointsToDeduct} points deducted successfully`,
      data: {
        transaction,
        newBalance: userPoints[userId].balance
      } 
    })
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: String(error) })
  }
})

/**
 * Get user points history
 * GET /api/points/users/:userId/history
 */
router.get('/users/:userId/history', (req, res) => {
  try {
    const { userId } = req.params
    const {
      transactionType,
      activityType,
      startDate,
      endDate,
      page = 1,
      limit = 20,
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = req.query
    
    let filtered = pointsTransactions.filter(t => t.userId === userId)
    
    // Apply filters
    if (transactionType) filtered = filtered.filter(t => t.transactionType === transactionType)
    if (activityType) filtered = filtered.filter(t => t.activityType === activityType)
    if (startDate) {
      const start = new Date(startDate as string)
      filtered = filtered.filter(t => new Date(t.createdAt) >= start)
    }
    if (endDate) {
      const end = new Date(endDate as string)
      filtered = filtered.filter(t => new Date(t.createdAt) <= end)
    }
    
    // Sorting
    filtered.sort((a, b) => {
      const aVal = a[sortBy as keyof typeof a]
      const bVal = b[sortBy as keyof typeof b]
      
      if (sortBy === 'createdAt') {
        const aDate = new Date(aVal as string)
        const bDate = new Date(bVal as string)
        return sortOrder === 'asc' ? aDate.getTime() - bDate.getTime() : bDate.getTime() - aDate.getTime()
      }
      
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

// --- Points Redemption Routes ---

/**
 * Get redemption items
 * GET /api/points/redemption
 */
router.get('/redemption', (req, res) => {
  try {
    const {
      category,
      isActive,
      isVipOnly,
      minPoints,
      maxPoints,
      search,
      page = 1,
      limit = 20,
      sortBy = 'pointsCost',
      sortOrder = 'asc'
    } = req.query
    
    let filtered = [...pointsRedemptionItems]
    
    // Apply filters
    if (category) filtered = filtered.filter(item => item.category === category)
    if (isActive !== undefined) filtered = filtered.filter(item => item.isActive === (isActive === 'true'))
    if (isVipOnly !== undefined) filtered = filtered.filter(item => item.isVipOnly === (isVipOnly === 'true'))
    if (minPoints) {
      const min = Number(minPoints)
      filtered = filtered.filter(item => item.pointsCost >= min)
    }
    if (maxPoints) {
      const max = Number(maxPoints)
      filtered = filtered.filter(item => item.pointsCost <= max)
    }
    
    // Search functionality
    if (search) {
      const searchTerm = String(search).toLowerCase()
      filtered = filtered.filter(item => 
        item.name.toLowerCase().includes(searchTerm) ||
        item.description?.toLowerCase().includes(searchTerm)
      )
    }
    
    // Sorting
    filtered.sort((a, b) => {
      const aVal = a[sortBy as keyof typeof a]
      const bVal = b[sortBy as keyof typeof b]
      
      if (sortBy === 'expirationDate' && aVal && bVal) {
        const aDate = new Date(aVal as string)
        const bDate = new Date(bVal as string)
        return sortOrder === 'asc' ? aDate.getTime() - bDate.getTime() : bDate.getTime() - aDate.getTime()
      }
      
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
 * Create redemption item
 * POST /api/points/redemption
 */
router.post('/redemption', (req, res) => {
  try {
    const isBatch = Array.isArray(req.body)
    
    if (isBatch) {
      const validation = batchPointsRedemptionItemSchema.safeParse(req.body)
      if (!validation.success) {
        return res.status(400).json({ success: false, errors: validation.error.errors })
      }
      
      const newItems = validation.data.map((item, index) => ({
        id: `redeem_${Date.now()}_${index}`,
        ...item,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }))
      
      pointsRedemptionItems.push(...newItems)
      res.status(201).json({ 
        success: true, 
        message: `Successfully created ${newItems.length} redemption items`,
        data: newItems 
      })
    } else {
      const validation = pointsRedemptionItemSchema.safeParse(req.body)
      if (!validation.success) {
        return res.status(400).json({ success: false, errors: validation.error.errors })
      }
      
      const newItem = {
        id: `redeem_${Date.now()}`,
        ...validation.data,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }
      
      pointsRedemptionItems.push(newItem)
      res.status(201).json({ 
        success: true, 
        message: 'Redemption item created successfully',
        data: newItem 
      })
    }
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: String(error) })
  }
})

/**
 * Update redemption item
 * PUT /api/points/redemption/:id
 */
router.put('/redemption/:id', (req, res) => {
  try {
    const validation = updatePointsRedemptionItemSchema.safeParse(req.body)
    if (!validation.success) {
      return res.status(400).json({ success: false, errors: validation.error.errors })
    }
    
    const index = pointsRedemptionItems.findIndex(item => item.id === req.params.id)
    if (index === -1) {
      return res.status(404).json({ success: false, message: 'Redemption item not found' })
    }
    
    pointsRedemptionItems[index] = {
      ...pointsRedemptionItems[index],
      ...validation.data,
      updatedAt: new Date().toISOString()
    }
    
    res.json({ 
      success: true, 
      message: 'Redemption item updated successfully',
      data: pointsRedemptionItems[index] 
    })
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: String(error) })
  }
})

/**
 * Delete redemption item
 * DELETE /api/points/redemption/:id
 */
router.delete('/redemption/:id', (req, res) => {
  try {
    const index = pointsRedemptionItems.findIndex(item => item.id === req.params.id)
    if (index === -1) {
      return res.status(404).json({ success: false, message: 'Redemption item not found' })
    }
    
    const deletedItem = pointsRedemptionItems[index]
    pointsRedemptionItems.splice(index, 1)
    
    res.json({ 
      success: true, 
      message: 'Redemption item deleted successfully',
      data: { deletedId: req.params.id, deletedItem } 
    })
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: String(error) })
  }
})

/**
 * Batch delete redemption items
 * DELETE /api/points/redemption/batch
 */
router.delete('/redemption/batch', (req, res) => {
  try {
    const { ids } = req.body
    if (!Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({ success: false, message: 'Invalid ids array' })
    }
    
    const deletedIds: string[] = []
    pointsRedemptionItems = pointsRedemptionItems.filter(item => {
      if (ids.includes(item.id)) {
        deletedIds.push(item.id)
        return false
      }
      return true
    })
    
    res.json({ 
      success: true, 
      message: `Successfully deleted ${deletedIds.length} redemption items`,
      data: { deletedIds } 
    })
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: String(error) })
  }
})

/**
 * Redeem points for an item
 * POST /api/points/redemption/:itemId/redeem
 */
router.post('/redemption/:itemId/redeem', (req, res) => {
  try {
    const { itemId } = req.params
    const validation = z.object({
      userId: z.string()
    }).safeParse(req.body)
    
    if (!validation.success) {
      return res.status(400).json({ success: false, errors: validation.error.errors })
    }
    
    const { userId } = validation.data
    
    // Find redemption item
    const item = pointsRedemptionItems.find(i => i.id === itemId)
    if (!item) {
      return res.status(404).json({ success: false, message: 'Redemption item not found' })
    }
    
    if (!item.isActive) {
      return res.status(400).json({ success: false, message: 'Redemption item is not active' })
    }
    
    if (item.quantity <= 0) {
      return res.status(400).json({ success: false, message: 'Redemption item is out of stock' })
    }
    
    // Check if user has enough points
    if (!userPoints[userId] || userPoints[userId].balance < item.pointsCost) {
      return res.status(400).json({ success: false, message: 'Insufficient points' })
    }
    
    // Update user balance
    userPoints[userId].balance -= item.pointsCost
    userPoints[userId].updatedAt = new Date().toISOString()
    
    // Update item quantity
    item.quantity -= 1
    item.updatedAt = new Date().toISOString()
    
    // Create transaction record
    const transaction = {
      id: `trans_${Date.now()}`,
      userId,
      activityType: 'redemption',
      activityId: itemId,
      points: -item.pointsCost,
      transactionType: 'redemption',
      reason: `Redeemed ${item.name}`,
      metadata: { itemId: item.id, itemName: item.name },
      createdAt: new Date().toISOString()
    }
    
    pointsTransactions.push(transaction)
    
    res.json({ 
      success: true, 
      message: `Successfully redeemed ${item.name} for ${item.pointsCost} points`,
      data: {
        transaction,
        newBalance: userPoints[userId].balance,
        item,
        redemptionId: `redemption_${Date.now()}`
      } 
    })
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: String(error) })
  }
})

/**
 * Get points statistics
 * GET /api/points/stats
 */
router.get('/stats', (req, res) => {
  try {
    const stats = {
      totalUsersWithPoints: Object.keys(userPoints).length,
      totalPointsDistributed: Object.values(userPoints).reduce((sum, user) => sum + user.balance, 0),
      totalTransactions: pointsTransactions.length,
      totalRewardPoints: pointsTransactions
        .filter(t => t.transactionType === 'reward')
        .reduce((sum, t) => sum + t.points, 0),
      totalRedemptionPoints: Math.abs(pointsTransactions
        .filter(t => t.transactionType === 'redemption')
        .reduce((sum, t) => sum + t.points, 0)),
      activeRules: pointsRules.filter(r => r.isActive).length,
      activeRedemptionItems: pointsRedemptionItems.filter(i => i.isActive).length,
      transactionsByActivity: pointsTransactions.reduce((acc, t) => {
        acc[t.activityType] = (acc[t.activityType] || 0) + 1
        return acc
      }, {} as Record<string, number>),
      pointsByActivity: pointsTransactions
        .filter(t => t.transactionType === 'reward')
        .reduce((acc, t) => {
          acc[t.activityType] = (acc[t.activityType] || 0) + t.points
          return acc
        }, {} as Record<string, number>)
    }
    
    res.json({ success: true, data: stats })
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: String(error) })
  }
})

export default router
