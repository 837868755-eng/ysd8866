/**
 * Authentication API Routes
 * Handle user registration, login, SMS verification, etc.
 */
import { Router, type Request, type Response } from 'express'
import { z } from 'zod'

const router = Router()

// Schemas for validation
const phoneSchema = z.string().regex(/^1[3-9]\d{9}$/, 'Invalid phone number')

const loginSchema = z.object({
  phone: phoneSchema,
  code: z.string().length(6, 'Verification code must be 6 digits'),
})

const registerSchema = z.object({
  phone: phoneSchema,
  code: z.string().length(6, 'Verification code must be 6 digits'),
  nickname: z.string().min(2).max(20),
  age: z.number().int().min(1).max(120).optional(),
  learningGoal: z.string().max(500).optional(),
})

const smsCodeSchema = z.object({
  phone: phoneSchema,
  type: z.enum(['login', 'register']).default('login'),
})

// Mock data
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
    lastLogin: '2024-01-20 10:30:00'
  }
]

let smsCodes = [
  {
    phone: '13800138000',
    code: '123456',
    type: 'login',
    createdAt: '2024-01-20 10:25:00',
    expiresAt: '2024-01-20 10:35:00',
    used: false
  }
]

let sessions = [
  {
    token: 'mock_token_123456',
    userId: '1',
    createdAt: '2024-01-20 10:30:00',
    expiresAt: '2024-01-27 10:30:00'
  }
]

const adminLoginSchema = z.object({
  username: z.string(),
  password: z.string()
})

/**
 * Admin Login
 * POST /api/auth/admin/login
 */
router.post('/admin/login', async (req: Request, res: Response): Promise<void> => {
  try {
    const validation = adminLoginSchema.safeParse(req.body)
    if (!validation.success) {
      res.status(400).json({ success: false, message: 'Invalid input' })
      return
    }

    const { username, password } = validation.data
    
    // Hardcoded admin credentials for demo
    if (username === 'admin' && password === 'admin123') {
       const token = `admin_token_${Date.now()}`
       // In real app: store admin session
       res.json({
         success: true,
         data: { token, username: 'admin' }
       })
    } else {
       res.status(401).json({ success: false, message: 'Invalid credentials' })
    }
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error' })
  }
})

/**
 * Send SMS verification code
 * POST /api/auth/sms-code
 */
router.post('/sms-code', async (req: Request, res: Response): Promise<void> => {
  try {
    const validation = smsCodeSchema.safeParse(req.body)
    
    if (!validation.success) {
      res.status(400).json({
        success: false,
        message: 'Validation error',
        errors: validation.error.errors
      })
      return
    }

    const { phone, type } = validation.data
    
    // Generate 6-digit code
    const code = String(Math.floor(100000 + Math.random() * 900000))
    
    // Mock SMS sending (in real app, integrate with SMS service)
    console.log(`Sending SMS to ${phone}: Your verification code is ${code}`)
    
    // Store SMS code
    const smsCode = {
      phone,
      code,
      type,
      createdAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + 10 * 60 * 1000).toISOString(), // 10 minutes
      used: false
    }
    
    // Remove old codes for this phone
    smsCodes = smsCodes.filter(sc => sc.phone !== phone)
    smsCodes.push(smsCode)
    
    res.json({
      success: true,
      message: 'SMS code sent successfully',
      data: {
        phone,
        expiresIn: 600 // 10 minutes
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
 * Login with phone and SMS code
 * POST /api/auth/login
 */
router.post('/login', async (req: Request, res: Response): Promise<void> => {
  try {
    const validation = loginSchema.safeParse(req.body)
    
    if (!validation.success) {
      res.status(400).json({
        success: false,
        message: 'Validation error',
        errors: validation.error.errors
      })
      return
    }

    const { phone, code } = validation.data
    
    // Find SMS code
    const smsCode = smsCodes.find(sc => 
      sc.phone === phone && 
      sc.code === code && 
      !sc.used &&
      new Date(sc.expiresAt) > new Date()
    )
    
    if (!smsCode) {
      res.status(400).json({
        success: false,
        message: 'Invalid or expired verification code'
      })
      return
    }
    
    // Mark SMS code as used
    smsCode.used = true
    
    // Find or create user
    let user = users.find(u => u.phone === phone)
    
    if (!user) {
      // Create new user
      user = {
        id: String(users.length + 1),
        phone,
        nickname: `用户${phone.slice(-4)}`,
        age: null,
        learningGoal: '',
        joinTime: new Date().toISOString(),
        points: 0,
        vipLevel: 0,
        isActive: true,
        lastLogin: new Date().toISOString()
      }
      users.push(user)
    } else {
      // Update last login
      user.lastLogin = new Date().toISOString()
    }
    
    // Generate session token
    const token = `token_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    
    // Store session
    const session = {
      token,
      userId: user.id,
      createdAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString() // 7 days
    }
    
    sessions.push(session)
    
    res.json({
      success: true,
      message: 'Login successful',
      data: {
        token,
        user: {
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
 * Register new user
 * POST /api/auth/register
 */
router.post('/register', async (req: Request, res: Response): Promise<void> => {
  try {
    const validation = registerSchema.safeParse(req.body)
    
    if (!validation.success) {
      res.status(400).json({
        success: false,
        message: 'Validation error',
        errors: validation.error.errors
      })
      return
    }

    const { phone, code, nickname, age, learningGoal } = validation.data
    
    // Find SMS code
    const smsCode = smsCodes.find(sc => 
      sc.phone === phone && 
      sc.code === code && 
      !sc.used &&
      new Date(sc.expiresAt) > new Date()
    )
    
    if (!smsCode) {
      res.status(400).json({
        success: false,
        message: 'Invalid or expired verification code'
      })
      return
    }
    
    // Check if user already exists
    const existingUser = users.find(u => u.phone === phone)
    if (existingUser) {
      res.status(409).json({
        success: false,
        message: 'Phone number already registered'
      })
      return
    }
    
    // Mark SMS code as used
    smsCode.used = true
    
    // Create new user
    const newUser = {
      id: String(users.length + 1),
      phone,
      nickname,
      age: age || null,
      learningGoal: learningGoal || '',
      joinTime: new Date().toISOString(),
      points: 100, // Registration bonus
      vipLevel: 0,
      isActive: true,
      lastLogin: new Date().toISOString()
    }
    
    users.push(newUser)
    
    // Generate session token
    const token = `token_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    
    // Store session
    const session = {
      token,
      userId: newUser.id,
      createdAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString() // 7 days
    }
    
    sessions.push(session)
    
    res.status(201).json({
      success: true,
      message: 'Registration successful',
      data: {
        token,
        user: {
          id: newUser.id,
          phone: newUser.phone,
          nickname: newUser.nickname,
          age: newUser.age,
          learningGoal: newUser.learningGoal,
          joinTime: newUser.joinTime,
          points: newUser.points,
          vipLevel: newUser.vipLevel,
          isActive: newUser.isActive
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
 * Logout user
 * POST /api/auth/logout
 */
router.post('/logout', async (req: Request, res: Response): Promise<void> => {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '')
    
    if (!token) {
      res.status(401).json({
        success: false,
        message: 'No token provided'
      })
      return
    }
    
    // Remove session
    const sessionIndex = sessions.findIndex(s => s.token === token)
    if (sessionIndex !== -1) {
      sessions.splice(sessionIndex, 1)
    }
    
    res.json({
      success: true,
      message: 'Logout successful'
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error'
    })
  }
})

/**
 * Get current user info
 * GET /api/auth/me
 */
router.get('/me', async (req: Request, res: Response): Promise<void> => {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '')
    
    if (!token) {
      res.status(401).json({
        success: false,
        message: 'No token provided'
      })
      return
    }
    
    // Find session
    const session = sessions.find(s => 
      s.token === token && 
      new Date(s.expiresAt) > new Date()
    )
    
    if (!session) {
      res.status(401).json({
        success: false,
        message: 'Invalid or expired token'
      })
      return
    }
    
    // Find user
    const user = users.find(u => u.id === session.userId)
    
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
        isActive: user.isActive,
        lastLogin: user.lastLogin
      }
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error'
    })
  }
})

export default router