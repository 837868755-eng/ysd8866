/**
 * File Upload and Management API Routes
 * Handle file uploads, downloads, batch operations
 */
import { Router, type Request, type Response } from 'express'
import { z } from 'zod'
import multer from 'multer'
import path from 'path'
import fs from 'fs'

const router = Router()

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = 'uploads/'
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true })
    }
    cb(null, uploadDir)
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9)
    const ext = path.extname(file.originalname)
    const name = path.basename(file.originalname, ext)
    cb(null, `${name}-${uniqueSuffix}${ext}`)
  }
})

const upload = multer({ 
  storage,
  limits: { fileSize: 50 * 1024 * 1024 }, // 50MB limit
  fileFilter: (req, file, cb) => {
    const allowedTypes = [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'text/plain',
      'image/jpeg',
      'image/png',
      'image/gif',
      'video/mp4',
      'video/mpeg',
      'audio/mpeg',
      'audio/wav'
    ]
    
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true)
    } else {
      cb(null, false)
    }
  }
})

// Schemas for validation
const fileUploadSchema = z.object({
  title: z.string().min(1).max(100),
  description: z.string().max(500).optional(),
  category: z.enum(['study', 'works', 'faq', 'service']),
  grade: z.string().optional(),
})

// Mock data
let uploadedFiles = [
  {
    id: '1',
    filename: 'sample.pdf',
    originalName: '英语学习资料.pdf',
    title: '英语学习资料',
    description: '小学英语同步课程资料',
    category: 'study',
    grade: 'p1',
    size: 1024000,
    mimetype: 'application/pdf',
    uploadedAt: '2024-01-01',
    downloadCount: 5
  }
]

/**
 * Upload single file
 * POST /api/uploads/single
 */
router.post('/single', upload.single('file'), async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.file) {
      res.status(400).json({
        success: false,
        message: 'No file uploaded'
      })
      return
    }

    const validation = fileUploadSchema.safeParse(JSON.parse(req.body.metadata || '{}'))
    
    if (!validation.success) {
      // Delete uploaded file if validation fails
      fs.unlinkSync(req.file.path)
      res.status(400).json({
        success: false,
        message: 'Validation error',
        errors: validation.error.errors
      })
      return
    }

    const { title, description, category, grade } = validation.data

    const newFile = {
      id: String(uploadedFiles.length + 1),
      filename: req.file.filename,
      originalName: req.file.originalname,
      title,
      description: description || '',
      category,
      grade: grade || '',
      size: req.file.size,
      mimetype: req.file.mimetype,
      uploadedAt: new Date().toISOString(),
      downloadCount: 0
    }

    uploadedFiles.push(newFile)

    res.json({
      success: true,
      message: 'File uploaded successfully',
      data: newFile
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error'
    })
  }
})

/**
 * Upload multiple files (batch)
 * POST /api/uploads/batch
 */
router.post('/batch', upload.array('files', 10), async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.files || !Array.isArray(req.files) || req.files.length === 0) {
      res.status(400).json({
        success: false,
        message: 'No files uploaded'
      })
      return
    }

    const metadata = JSON.parse(req.body.metadata || '[]')
    
    if (!Array.isArray(metadata) || metadata.length !== req.files.length) {
      // Delete uploaded files if metadata mismatch
      req.files.forEach(file => fs.unlinkSync(file.path))
      res.status(400).json({
        success: false,
        message: 'Metadata mismatch'
      })
      return
    }

    const uploadedFilesData = []
    
    for (let i = 0; i < req.files.length; i++) {
      const file = req.files[i]
      const fileMetadata = metadata[i]
      
      const validation = fileUploadSchema.safeParse(fileMetadata)
      
      if (!validation.success) {
        // Delete this specific file if validation fails
        fs.unlinkSync(file.path)
        continue
      }

      const { title, description, category, grade } = validation.data

      const newFile = {
        id: String(uploadedFiles.length + i + 1),
        filename: file.filename,
        originalName: file.originalname,
        title,
        description: description || '',
        category,
        grade: grade || '',
        size: file.size,
        mimetype: file.mimetype,
        uploadedAt: new Date().toISOString(),
        downloadCount: 0
      }

      uploadedFiles.push(newFile)
      uploadedFilesData.push(newFile)
    }

    res.json({
      success: true,
      message: `Batch upload completed: ${uploadedFilesData.length}/${req.files.length} files`,
      data: uploadedFilesData
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error'
    })
  }
})

/**
 * Get uploaded files list
 * GET /api/uploads
 */
router.get('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const { page = 1, limit = 10, category, grade, search } = req.query
    const pageNum = Number(page)
    const limitNum = Number(limit)
    
    let filteredFiles = uploadedFiles
    
    // Apply filters
    if (category) {
      filteredFiles = filteredFiles.filter(f => f.category === category)
    }
    
    if (grade) {
      filteredFiles = filteredFiles.filter(f => f.grade === grade)
    }
    
    if (search) {
      const searchTerm = String(search).toLowerCase()
      filteredFiles = filteredFiles.filter(f => 
        f.title.toLowerCase().includes(searchTerm) ||
        f.originalName.toLowerCase().includes(searchTerm) ||
        f.description.toLowerCase().includes(searchTerm)
      )
    }
    
    const startIndex = (pageNum - 1) * limitNum
    const endIndex = startIndex + limitNum
    const paginatedFiles = filteredFiles.slice(startIndex, endIndex)
    
    res.json({
      success: true,
      data: {
        files: paginatedFiles,
        pagination: {
          page: pageNum,
          limit: limitNum,
          total: filteredFiles.length,
          pages: Math.ceil(filteredFiles.length / limitNum)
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
 * Download file
 * GET /api/uploads/download/:id
 */
router.get('/download/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params
    const file = uploadedFiles.find(f => f.id === id)
    
    if (!file) {
      res.status(404).json({
        success: false,
        message: 'File not found'
      })
      return
    }

    const filePath = path.join('uploads/', file.filename)
    
    if (!fs.existsSync(filePath)) {
      res.status(404).json({
        success: false,
        message: 'File not found on disk'
      })
      return
    }

    // Update download count
    file.downloadCount++

    res.download(filePath, file.originalName)
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error'
    })
  }
})

/**
 * Delete file
 * DELETE /api/uploads/:id
 */
router.delete('/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params
    const fileIndex = uploadedFiles.findIndex(f => f.id === id)
    
    if (fileIndex === -1) {
      res.status(404).json({
        success: false,
        message: 'File not found'
      })
      return
    }

    const file = uploadedFiles[fileIndex]
    const filePath = path.join('uploads/', file.filename)
    
    // Delete from disk
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath)
    }
    
    // Remove from records
    uploadedFiles.splice(fileIndex, 1)
    
    res.json({
      success: true,
      message: 'File deleted successfully'
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error'
    })
  }
})

/**
 * Get file statistics
 * GET /api/uploads/stats
 */
router.get('/stats', async (req: Request, res: Response): Promise<void> => {
  try {
    const stats = {
      totalFiles: uploadedFiles.length,
      totalSize: uploadedFiles.reduce((sum, f) => sum + f.size, 0),
      categories: {
        study: uploadedFiles.filter(f => f.category === 'study').length,
        works: uploadedFiles.filter(f => f.category === 'works').length,
        faq: uploadedFiles.filter(f => f.category === 'faq').length,
        service: uploadedFiles.filter(f => f.category === 'service').length,
      },
      totalDownloads: uploadedFiles.reduce((sum, f) => sum + f.downloadCount, 0)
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