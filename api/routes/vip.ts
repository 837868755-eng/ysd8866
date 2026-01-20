/**
 * VIP and Points Management API Routes
 * Handle VIP levels, points, activation codes, etc.
 */
import { Router, type Request, type Response } from 'express'
import { z } from 'zod'

const router = Router()

// Schemas for validation
const vipUnlockSchema = z.object({
  userId: z.string(),
  gradeId: z.string(),
  courseType: z.enum(['sync', 'self']),
})

const pointsUpdateSchema = z.object({
  userId: z.string(),
  points: z.number().int(),
  type: z.enum(['add', 'deduct']),
  description: z.string().optional(),
})

const activationCodeSchema = z.object({
  code: z.string().min(6).max(20),
  gradeIds: z.array(z.string()),
})

// Mock data
let vipUnlocks = [
  { id: '1', userId: '1', gradeId: 'p1a', courseType: 'sync', unlockedAt: '2024-01-15' }
]

let pointsRecords = [
  { id: '1', userId: '1', points: 100, type: 'add', description: '注册奖励', createdAt: '2024-01-01' }
]

let activationCodes = [
  { id: '1', code: 'VIP2024', gradeIds: ['p1a', 'p1b'], isUsed: false, createdAt: '2024-01-01' }
]

/**
 * Get user VIP status
 * GET /api/vip/status/:userId
 */
router.get('/status/:userId', async (req: Request, res: Response): Promise<void> => {
  try {
    const { userId } = req.params
    const userUnlocks = vipUnlocks.filter(v => v.userId === userId)
    
    res.json({
      success: true,
      data: {
        unlockedGrades: userUnlocks,
        totalUnlocked: userUnlocks.length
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
 * Unlock VIP grade
 * POST /api/vip/unlock
 */
router.post('/unlock', async (req: Request, res: Response): Promise<void> => {
  try {
    const validation = vipUnlockSchema.safeParse(req.body)
    
    if (!validation.success) {
      res.status(400).json({
        success: false,
        message: 'Validation error',
        errors: validation.error.errors
      })
      return
    }

    const { userId, gradeId, courseType } = validation.data
    
    // Check if already unlocked
    const existing = vipUnlocks.find(v => 
      v.userId === userId && 
      v.gradeId === gradeId && 
      v.courseType === courseType
    )
    
    if (existing) {
      res.status(409).json({
        success: false,
        message: 'Grade already unlocked'
      })
      return
    }

    const newUnlock = {
      id: String(vipUnlocks.length + 1),
      userId,
      gradeId,
      courseType,
      unlockedAt: new Date().toISOString()
    }

    vipUnlocks.push(newUnlock)

    res.json({
      success: true,
      message: 'VIP unlocked successfully',
      data: newUnlock
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error'
    })
  }
})

/**
 * Get user points
 * GET /api/vip/points/:userId
 */
router.get('/points/:userId', async (req: Request, res: Response): Promise<void> => {
  try {
    const { userId } = req.params
    const userPoints = pointsRecords.filter(p => p.userId === userId)
    const totalPoints = userPoints.reduce((sum, p) => 
      sum + (p.type === 'add' ? p.points : -p.points), 0
    )
    
    res.json({
      success: true,
      data: {
        totalPoints,
        records: userPoints,
        recordCount: userPoints.length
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
 * Update user points
 * POST /api/vip/points
 */
router.post('/points', async (req: Request, res: Response): Promise<void> => {
  try {
    const validation = pointsUpdateSchema.safeParse(req.body)
    
    if (!validation.success) {
      res.status(400).json({
        success: false,
        message: 'Validation error',
        errors: validation.error.errors
      })
      return
    }

    const { userId, points, type, description } = validation.data
    
    const newRecord = {
      id: String(pointsRecords.length + 1),
      userId,
      points,
      type,
      description: description || '',
      createdAt: new Date().toISOString()
    }

    pointsRecords.push(newRecord)

    res.json({
      success: true,
      message: 'Points updated successfully',
      data: newRecord
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error'
    })
  }
})

/**
 * Validate activation code
 * POST /api/vip/activate
 */
router.post('/activate', async (req: Request, res: Response): Promise<void> => {
  try {
    const validation = activationCodeSchema.safeParse(req.body)
    
    if (!validation.success) {
      res.status(400).json({
        success: false,
        message: 'Validation error',
        errors: validation.error.errors
      })
      return
    }

    const { code, gradeIds } = validation.data
    const activationCode = activationCodes.find(c => c.code === code)
    
    if (!activationCode) {
      res.status(404).json({
        success: false,
        message: 'Invalid activation code'
      })
      return
    }
    
    if (activationCode.isUsed) {
      res.status(409).json({
        success: false,
        message: 'Activation code already used'
      })
      return
    }

    // Mark code as used
    activationCode.isUsed = true
    
    // Unlock grades (mock implementation)
    const unlockedGrades = gradeIds.map(gradeId => ({
      id: String(vipUnlocks.length + gradeIds.indexOf(gradeId) + 1),
      userId: req.body.userId || '1', // Should get from auth
      gradeId,
      courseType: 'sync' as const,
      unlockedAt: new Date().toISOString()
    }))

    vipUnlocks.push(...unlockedGrades)

    res.json({
      success: true,
      message: 'Activation successful',
      data: {
        unlockedGrades,
        codeId: activationCode.id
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
 * Get activation codes (admin)
 * GET /api/vip/codes
 */
router.get('/codes', async (req: Request, res: Response): Promise<void> => {
  try {
    const { page = 1, limit = 10 } = req.query
    const pageNum = Number(page)
    const limitNum = Number(limit)
    
    const startIndex = (pageNum - 1) * limitNum
    const endIndex = startIndex + limitNum
    const paginatedCodes = activationCodes.slice(startIndex, endIndex)
    
    res.json({
      success: true,
      data: {
        codes: paginatedCodes,
        pagination: {
          page: pageNum,
          limit: limitNum,
          total: activationCodes.length,
          pages: Math.ceil(activationCodes.length / limitNum)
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
 * Create activation code (admin)
 * POST /api/vip/codes
 */
router.post('/codes', async (req: Request, res: Response): Promise<void> => {
  try {
    const { code, gradeIds } = req.body
    
    if (!code || !Array.isArray(gradeIds)) {
      res.status(400).json({
        success: false,
        message: 'Invalid request data'
      })
      return
    }

    const existingCode = activationCodes.find(c => c.code === code)
    if (existingCode) {
      res.status(409).json({
        success: false,
        message: 'Code already exists'
      })
      return
    }

    const newCode = {
      id: String(activationCodes.length + 1),
      code,
      gradeIds,
      isUsed: false,
      createdAt: new Date().toISOString()
    }

    activationCodes.push(newCode)

    res.status(201).json({
      success: true,
      message: 'Activation code created successfully',
      data: newCode
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error'
    })
  }
})

export default router