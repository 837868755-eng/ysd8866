/**
 * User Management API Routes
 * Handle user CRUD operations, profile management, etc.
 */
import { Router, type Request, type Response } from 'express'
import { z } from 'zod'

const router = Router()

// User schema for validation
const userSchema = z.object({
  phone: z.string().regex(/^1[3-9]\d{9}$/, 'Invalid phone number'),
  nickname: z.string().min(2).max(20),
  age: z.number().int().min(1).max(120).optional(),
  learningGoal: z.string().max(500).optional(),
})

const updateProfileSchema = userSchema.partial()

// Mock user data (replace with database)
let users = [
  {
    id: '1',
    phone: '13800138000',
    nickname: '学霸小明',
    age: 12,
    learningGoal: '提高英语成绩',
    joinTime: '2024-01-01',
    points: 100,
    vipLevel: 0,
    isActive: true,
  }
]

/**
 * Get user profile
 * GET /api/users/profile/:id
 */
router.get('/profile/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params
    const user = users.find(u => u.id === id)
    
    if (!user) {
      res.status(404).json({
        success: false,
        message: 'User not found'
      })
      return
    }

    res.json({
      success: true,
      data: {
        id: user.id,
        phone: user.phone,
        nickname: user.nickname,
        age: user.age,
        learningGoal: user.learningGoal,
        joinTime: user.joinTime,
        points: user.points,
        vipLevel: user.vipLevel,
        isActive: user.isActive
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
 * Update user profile
 * PUT /api/users/profile/:id
 */
router.put('/profile/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params
    const validation = updateProfileSchema.safeParse(req.body)
    
    if (!validation.success) {
      res.status(400).json({
        success: false,
        message: 'Validation error',
        errors: validation.error.errors
      })
      return
    }

    const userIndex = users.findIndex(u => u.id === id)
    if (userIndex === -1) {
      res.status(404).json({
        success: false,
        message: 'User not found'
      })
      return
    }

    users[userIndex] = {
      ...users[userIndex],
      ...validation.data
    }

    res.json({
      success: true,
      message: 'Profile updated successfully',
      data: users[userIndex]
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error'
    })
  }
})

/**
 * Get user list (admin)
 * GET /api/users
 */
router.get('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const { page = 1, limit = 10, search } = req.query
    const pageNum = Number(page)
    const limitNum = Number(limit)
    
    let filteredUsers = users
    
    if (search) {
      const searchTerm = String(search).toLowerCase()
      filteredUsers = users.filter(user => 
        user.nickname.toLowerCase().includes(searchTerm) ||
        user.phone.includes(searchTerm)
      )
    }
    
    const startIndex = (pageNum - 1) * limitNum
    const endIndex = startIndex + limitNum
    const paginatedUsers = filteredUsers.slice(startIndex, endIndex)
    
    res.json({
      success: true,
      data: {
        users: paginatedUsers,
        pagination: {
          page: pageNum,
          limit: limitNum,
          total: filteredUsers.length,
          pages: Math.ceil(filteredUsers.length / limitNum)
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
 * Create user (admin)
 * POST /api/users
 */
router.post('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const validation = userSchema.safeParse(req.body)
    
    if (!validation.success) {
      res.status(400).json({
        success: false,
        message: 'Validation error',
        errors: validation.error.errors
      })
      return
    }

    const existingUser = users.find(u => u.phone === validation.data.phone)
    if (existingUser) {
      res.status(409).json({
        success: false,
        message: 'Phone number already registered'
      })
      return
    }

    const newUser = {
      id: String(users.length + 1),
      phone: validation.data.phone,
      nickname: validation.data.nickname,
      age: validation.data.age ?? null,
      learningGoal: validation.data.learningGoal ?? '',
      joinTime: new Date().toISOString(),
      points: 0,
      vipLevel: 0,
      isActive: true
    }

    users.push(newUser)

    res.status(201).json({
      success: true,
      message: 'User created successfully',
      data: newUser
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error'
    })
  }
})

/**
 * Delete user (admin)
 * DELETE /api/users/:id
 */
router.delete('/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params
    const userIndex = users.findIndex(u => u.id === id)
    
    if (userIndex === -1) {
      res.status(404).json({
        success: false,
        message: 'User not found'
      })
      return
    }

    users.splice(userIndex, 1)
    
    res.json({
      success: true,
      message: 'User deleted successfully'
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error'
    })
  }
})

export default router