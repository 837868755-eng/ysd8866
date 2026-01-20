/**
 * Learning Works and Progress API Routes
 * Handle student works, learning records, progress tracking
 */
import { Router, type Request, type Response } from 'express'
import { z } from 'zod'

const router = Router()

// Schemas for validation
const workSchema = z.object({
  userId: z.string(),
  title: z.string().min(2).max(100),
  description: z.string().max(500).optional(),
  type: z.enum(['video', 'audio', 'document', 'image']),
  grade: z.string().optional(),
  subject: z.string().optional(),
  fileUrl: z.string().url().optional(),
})

const learningRecordSchema = z.object({
  userId: z.string(),
  courseId: z.string(),
  courseType: z.enum(['sync', 'self']),
  grade: z.string(),
  duration: z.number().int().min(1), // in minutes
  score: z.number().min(0).max(100).optional(),
  completed: z.boolean().default(false),
})

const activityLogSchema = z.object({
  userId: z.string(),
  action: z.string().min(2).max(100),
  details: z.string().max(500).optional(),
  type: z.enum(['login', 'study', 'upload', 'download', 'vip', 'points']).default('study'),
})

// Mock data
let works: Array<{
  id: string
  userId: string
  title: string
  description: string
  type: string
  grade: string
  subject: string
  fileUrl: string
  createdAt: string
  likes: number
  views: number
}> = [
  {
    id: '1',
    userId: '1',
    title: '英语口语练习',
    description: '小学三年级英语口语练习作品',
    type: 'audio' as const,
    grade: 'p3',
    subject: 'english',
    fileUrl: '/uploads/works/audio_123.mp3',
    createdAt: '2024-01-15',
    likes: 5,
    views: 20
  },
  {
    id: '2',
    userId: '1',
    title: '英语单词听写',
    description: '小学四年级英语单词听写视频',
    type: 'video' as const,
    grade: 'p4',
    subject: 'english',
    fileUrl: '/uploads/works/video_456.mp4',
    createdAt: '2024-01-16',
    likes: 8,
    views: 35
  }
]

let learningRecords: Array<{
  id: string
  userId: string
  courseId: string
  courseType: string
  grade: string
  duration: number
  score: number
  completed: boolean
  createdAt: string
}> = [
  {
    id: '1',
    userId: '1',
    courseId: 'p1a_lesson1',
    courseType: 'sync' as const,
    grade: 'p1',
    duration: 30,
    score: 85,
    completed: true,
    createdAt: '2024-01-10'
  },
  {
    id: '2',
    userId: '1',
    courseId: 'p1b_lesson2',
    courseType: 'self' as const,
    grade: 'p1',
    duration: 25,
    score: 90,
    completed: true,
    createdAt: '2024-01-11'
  }
]

let activityLogs: Array<{
  id: string
  userId: string
  action: string
  details: string
  type: string
  createdAt: string
}> = [
  {
    id: '1',
    userId: '1',
    action: '登录系统',
    details: '用户通过手机号登录',
    type: 'login' as const,
    createdAt: '2024-01-20 09:30:00'
  },
  {
    id: '2',
    userId: '1',
    action: '完成同步课P1A',
    details: '完成了小学同步课程P1A的学习',
    type: 'study' as const,
    createdAt: '2024-01-20 10:15:00'
  }
]

/**
 * Get user works
 * GET /api/works/user/:userId
 */
router.get('/user/:userId', async (req: Request, res: Response): Promise<void> => {
  try {
    const { userId } = req.params
    const { page = 1, limit = 10, type, grade, subject } = req.query
    const pageNum = Number(page)
    const limitNum = Number(limit)
    
    let filteredWorks = works.filter(work => work.userId === userId)
    
    if (type) {
      filteredWorks = filteredWorks.filter(work => work.type === type)
    }
    
    if (grade) {
      filteredWorks = filteredWorks.filter(work => work.grade === grade)
    }
    
    if (subject) {
      filteredWorks = filteredWorks.filter(work => work.subject === subject)
    }
    
    const startIndex = (pageNum - 1) * limitNum
    const endIndex = startIndex + limitNum
    const paginatedWorks = filteredWorks.slice(startIndex, endIndex)
    
    res.json({
      success: true,
      data: {
        works: paginatedWorks,
        pagination: {
          page: pageNum,
          limit: limitNum,
          total: filteredWorks.length,
          pages: Math.ceil(filteredWorks.length / limitNum)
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
 * Create work
 * POST /api/works
 */
router.post('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const validation = workSchema.safeParse(req.body)
    
    if (!validation.success) {
      res.status(400).json({
        success: false,
        message: 'Validation error',
        errors: validation.error.errors
      })
      return
    }

    const newWork = {
      id: String(works.length + 1),
      userId: validation.data.userId,
      title: validation.data.title,
      description: validation.data.description ?? '',
      type: validation.data.type,
      grade: validation.data.grade ?? '',
      subject: validation.data.subject ?? '',
      fileUrl: validation.data.fileUrl ?? '',
      createdAt: new Date().toISOString(),
      likes: 0,
      views: 0
    }

    works.push(newWork)

    res.status(201).json({
      success: true,
      message: 'Work created successfully',
      data: newWork
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error'
    })
  }
})

/**
 * Get learning records
 * GET /api/works/records/:userId
 */
router.get('/records/:userId', async (req: Request, res: Response): Promise<void> => {
  try {
    const { userId } = req.params
    const { page = 1, limit = 10, courseType, grade, completed } = req.query
    const pageNum = Number(page)
    const limitNum = Number(limit)
    
    let filteredRecords = learningRecords.filter(record => record.userId === userId)
    
    if (courseType) {
      filteredRecords = filteredRecords.filter(record => record.courseType === courseType)
    }
    
    if (grade) {
      filteredRecords = filteredRecords.filter(record => record.grade === grade)
    }
    
    if (completed !== undefined) {
      const isCompleted = completed === 'true'
      filteredRecords = filteredRecords.filter(record => record.completed === isCompleted)
    }
    
    const startIndex = (pageNum - 1) * limitNum
    const endIndex = startIndex + limitNum
    const paginatedRecords = filteredRecords.slice(startIndex, endIndex)
    
    const totalDuration = filteredRecords.reduce((sum, record) => sum + record.duration, 0)
    const completedCount = filteredRecords.filter(record => record.completed).length
    const averageScore = filteredRecords
      .filter(record => record.score !== undefined)
      .reduce((sum, record, _, arr) => sum + (record.score || 0) / arr.length, 0)
    
    res.json({
      success: true,
      data: {
        records: paginatedRecords,
        statistics: {
          totalDuration,
          completedCount,
          averageScore: Math.round(averageScore),
          totalRecords: filteredRecords.length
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
 * Create learning record
 * POST /api/works/records
 */
router.post('/records', async (req: Request, res: Response): Promise<void> => {
  try {
    const validation = learningRecordSchema.safeParse(req.body)
    
    if (!validation.success) {
      res.status(400).json({
        success: false,
        message: 'Validation error',
        errors: validation.error.errors
      })
      return
    }

    const newRecord = {
      id: String(learningRecords.length + 1),
      userId: validation.data.userId,
      courseId: validation.data.courseId,
      courseType: validation.data.courseType,
      grade: validation.data.grade,
      duration: validation.data.duration,
      score: validation.data.score ?? 0,
      completed: validation.data.completed ?? false,
      createdAt: new Date().toISOString()
    }

    learningRecords.push(newRecord)

    res.status(201).json({
      success: true,
      message: 'Learning record created successfully',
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
 * Get activity logs
 * GET /api/works/logs/:userId
 */
router.get('/logs/:userId', async (req: Request, res: Response): Promise<void> => {
  try {
    const { userId } = req.params
    const { page = 1, limit = 20, type } = req.query
    const pageNum = Number(page)
    const limitNum = Number(limit)
    
    let filteredLogs = activityLogs.filter(log => log.userId === userId)
    
    if (type) {
      filteredLogs = filteredLogs.filter(log => log.type === type)
    }
    
    const startIndex = (pageNum - 1) * limitNum
    const endIndex = startIndex + limitNum
    const paginatedLogs = filteredLogs.slice(startIndex, endIndex)
    
    res.json({
      success: true,
      data: {
        logs: paginatedLogs,
        pagination: {
          page: pageNum,
          limit: limitNum,
          total: filteredLogs.length,
          pages: Math.ceil(filteredLogs.length / limitNum)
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
 * Create activity log
 * POST /api/works/logs
 */
router.post('/logs', async (req: Request, res: Response): Promise<void> => {
  try {
    const validation = activityLogSchema.safeParse(req.body)
    
    if (!validation.success) {
      res.status(400).json({
        success: false,
        message: 'Validation error',
        errors: validation.error.errors
      })
      return
    }

    const newLog = {
      id: String(activityLogs.length + 1),
      userId: validation.data.userId,
      action: validation.data.action,
      details: validation.data.details ?? '',
      type: validation.data.type,
      createdAt: new Date().toISOString()
    }

    activityLogs.push(newLog)

    res.status(201).json({
      success: true,
      message: 'Activity log created successfully',
      data: newLog
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error'
    })
  }
})

/**
 * Export user data (works, records, logs)
 * GET /api/works/export/:userId
 */
router.get('/export/:userId', async (req: Request, res: Response): Promise<void> => {
  try {
    const { userId } = req.params
    const { format = 'json' } = req.query
    
    const userWorks = works.filter(work => work.userId === userId)
    const userRecords = learningRecords.filter(record => record.userId === userId)
    const userLogs = activityLogs.filter(log => log.userId === userId)
    
    const exportData = {
      userId,
      exportTime: new Date().toISOString(),
      works: userWorks,
      learningRecords: userRecords,
      activityLogs: userLogs,
      summary: {
        totalWorks: userWorks.length,
        totalLearningTime: userRecords.reduce((sum, record) => sum + record.duration, 0),
        completedCourses: userRecords.filter(record => record.completed).length,
        totalActivities: userLogs.length
      }
    }
    
    if (format === 'json') {
      res.json({
        success: true,
        data: exportData
      })
    } else {
      // For CSV format
      const csvData = convertToCSV(exportData)
      res.setHeader('Content-Type', 'text/csv')
      res.setHeader('Content-Disposition', `attachment; filename="user_${userId}_data.csv"`)
      res.send(csvData)
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error'
    })
  }
})

/**
 * Helper function to convert data to CSV
 */
function convertToCSV(data: any): string {
  // Simple CSV conversion for learning records
  const records = data.learningRecords
  if (!records || records.length === 0) return 'No data available'
  
  const headers = Object.keys(records[0]).join(',')
  const rows = records.map((record: any) => Object.values(record).join(','))
  
  return [headers, ...rows].join('\n')
}

export default router