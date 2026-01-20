
/**
 * Custom Project (定制项目) API Routes with AI Companion Features
 * Comprehensive management for custom videos, AI study documents, and AI Q&A
 */
import { Router, type Request, type Response } from 'express'
import { z } from 'zod'

const router = Router()

// --- Enhanced Schemas ---

// Custom Video Schema with comprehensive fields
const customVideoSchema = z.object({
  title: z.string().min(2).max(100),
  url: z.string().url(),
  coverUrl: z.string().url().optional(),
  category: z.string().optional(),
  subCategory: z.string().optional(),
  description: z.string().max(500).optional(),
  duration: z.number().int().positive().optional(), // in seconds
  level: z.enum(['beginner', 'intermediate', 'advanced']).default('beginner'),
  isActive: z.boolean().default(true),
  isVip: z.boolean().default(false),
  orderIndex: z.number().int().default(0),
  pointsReward: z.number().int().default(0),
})

const updateCustomVideoSchema = customVideoSchema.partial()
const batchCustomVideoSchema = z.array(customVideoSchema)

// AI Study Document Schema with comprehensive fields
const aiStudyDocSchema = z.object({
  title: z.string().min(2).max(100),
  url: z.string().url(), // PDF, text, or other document file URL
  relatedVideoId: z.string().optional(), // Link to custom video
  documentType: z.enum(['pdf', 'text', 'image', 'audio', 'video']).default('pdf'),
  description: z.string().max(500).optional(),
  level: z.enum(['beginner', 'intermediate', 'advanced']).default('beginner'),
  tags: z.array(z.string().min(1)).optional(),
  isActive: z.boolean().default(true),
  isVip: z.boolean().default(false),
  orderIndex: z.number().int().default(0),
})

const updateAiStudyDocSchema = aiStudyDocSchema.partial()
const batchAiStudyDocSchema = z.array(aiStudyDocSchema)

// AI Q&A Schema with comprehensive fields
const aiQaSchema = z.object({
  videoId: z.string(),
  timestamp: z.number().int().nonnegative(), // seconds
  question: z.string().min(5).max(200),
  options: z.array(z.string().min(1).max(100)), // multiple choice options
  correctIndex: z.number().int().nonnegative(),
  explanation: z.string().max(500).optional(),
  difficulty: z.enum(['easy', 'medium', 'hard']).default('medium'),
  isActive: z.boolean().default(true),
  pointsReward: z.number().int().default(0),
  orderIndex: z.number().int().default(0),
})

const updateAiQaSchema = aiQaSchema.partial()
const batchAiQaSchema = z.array(aiQaSchema)

// --- Enhanced Mock Data ---
let customVideos: any[] = []
let aiDocs: any[] = []
let aiQas: any[] = []

// --- Custom Videos Routes ---

/**
 * Get custom videos with comprehensive filtering
 * GET /api/custom/videos?category=math&level=beginner
 */
router.get('/videos', (req, res) => {
  try {
    const {
      category,
      subCategory,
      level,
      isActive,
      isVip,
      search,
      page = 1,
      limit = 20,
      sortBy = 'orderIndex',
      sortOrder = 'asc'
    } = req.query
    
    let filtered = [...customVideos]
    
    // Apply filters
    if (category) filtered = filtered.filter(v => v.category === category)
    if (subCategory) filtered = filtered.filter(v => v.subCategory === subCategory)
    if (level) filtered = filtered.filter(v => v.level === level)
    if (isActive !== undefined) filtered = filtered.filter(v => v.isActive === (isActive === 'true'))
    if (isVip !== undefined) filtered = filtered.filter(v => v.isVip === (isVip === 'true'))
    
    // Search functionality
    if (search) {
      const searchTerm = String(search).toLowerCase()
      filtered = filtered.filter(v => 
        v.title.toLowerCase().includes(searchTerm) ||
        v.description?.toLowerCase().includes(searchTerm)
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
 * Get single custom video by ID
 * GET /api/custom/videos/:id
 */
router.get('/videos/:id', (req, res) => {
  try {
    const video = customVideos.find(v => v.id === req.params.id)
    if (!video) {
      return res.status(404).json({ success: false, message: 'Video not found' })
    }
    res.json({ success: true, data: video })
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: String(error) })
  }
})

/**
 * Create single or multiple custom videos
 * POST /api/custom/videos
 */
router.post('/videos', (req, res) => {
  try {
    const isBatch = Array.isArray(req.body)
    
    if (isBatch) {
      const validation = batchCustomVideoSchema.safeParse(req.body)
      if (!validation.success) {
        return res.status(400).json({ success: false, errors: validation.error.errors })
      }
      
      const newVideos = validation.data.map((video, index) => ({
        id: `cv_${Date.now()}_${index}`,
        ...video,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }))
      
      customVideos.push(...newVideos)
      res.status(201).json({ 
        success: true, 
        message: `Successfully created ${newVideos.length} videos`,
        data: newVideos 
      })
    } else {
      const validation = customVideoSchema.safeParse(req.body)
      if (!validation.success) {
        return res.status(400).json({ success: false, errors: validation.error.errors })
      }
      
      const newVideo = {
        id: `cv_${Date.now()}`,
        ...validation.data,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }
      
      customVideos.push(newVideo)
      res.status(201).json({ 
        success: true, 
        message: 'Video created successfully',
        data: newVideo 
      })
    }
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: String(error) })
  }
})

/**
 * Update custom video
 * PUT /api/custom/videos/:id
 */
router.put('/videos/:id', (req, res) => {
  try {
    const validation = updateCustomVideoSchema.safeParse(req.body)
    if (!validation.success) {
      return res.status(400).json({ success: false, errors: validation.error.errors })
    }
    
    const index = customVideos.findIndex(v => v.id === req.params.id)
    if (index === -1) {
      return res.status(404).json({ success: false, message: 'Video not found' })
    }
    
    customVideos[index] = {
      ...customVideos[index],
      ...validation.data,
      updatedAt: new Date().toISOString()
    }
    
    res.json({ 
      success: true, 
      message: 'Video updated successfully',
      data: customVideos[index] 
    })
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: String(error) })
  }
})

/**
 * Delete custom video
 * DELETE /api/custom/videos/:id
 */
router.delete('/videos/:id', (req, res) => {
  try {
    const index = customVideos.findIndex(v => v.id === req.params.id)
    if (index === -1) {
      return res.status(404).json({ success: false, message: 'Video not found' })
    }
    
    // Check if video has related documents or Q&A
    const hasRelatedDocs = aiDocs.some(doc => doc.relatedVideoId === req.params.id)
    const hasRelatedQas = aiQas.some(qa => qa.videoId === req.params.id)
    
    if (hasRelatedDocs || hasRelatedQas) {
      return res.status(400).json({ 
        success: false, 
        message: 'Cannot delete video with related content. Please remove associated documents and Q&A first.' 
      })
    }
    
    const deletedVideo = customVideos[index]
    customVideos.splice(index, 1)
    
    res.json({ 
      success: true, 
      message: 'Video deleted successfully',
      data: { deletedId: req.params.id, deletedVideo } 
    })
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: String(error) })
  }
})

/**
 * Batch delete custom videos
 * DELETE /api/custom/videos/batch
 */
router.delete('/videos/batch', (req, res) => {
  try {
    const { ids } = req.body
    if (!Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({ success: false, message: 'Invalid ids array' })
    }
    
    // Check if any videos have related content
    const videosWithRelatedContent: string[] = []
    ids.forEach(id => {
      const hasRelatedDocs = aiDocs.some(doc => doc.relatedVideoId === id)
      const hasRelatedQas = aiQas.some(qa => qa.videoId === id)
      if (hasRelatedDocs || hasRelatedQas) {
        videosWithRelatedContent.push(id)
      }
    })
    
    if (videosWithRelatedContent.length > 0) {
      return res.status(400).json({ 
        success: false, 
        message: `Cannot delete videos with related content: ${videosWithRelatedContent.join(', ')}`,
        data: { videosWithRelatedContent } 
      })
    }
    
    const deletedIds: string[] = []
    customVideos = customVideos.filter(v => {
      if (ids.includes(v.id)) {
        deletedIds.push(v.id)
        return false
      }
      return true
    })
    
    res.json({ 
      success: true, 
      message: `Successfully deleted ${deletedIds.length} videos`,
      data: { deletedIds } 
    })
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: String(error) })
  }
})

// --- AI Study Documents Routes ---

/**
 * Get AI study documents with comprehensive filtering
 * GET /api/custom/docs?relatedVideoId=cv_123456&documentType=pdf
 */
router.get('/docs', (req, res) => {
  try {
    const {
      relatedVideoId,
      documentType,
      level,
      isActive,
      isVip,
      search,
      page = 1,
      limit = 20,
      sortBy = 'orderIndex',
      sortOrder = 'asc'
    } = req.query
    
    let filtered = [...aiDocs]
    
    // Apply filters
    if (relatedVideoId) filtered = filtered.filter(doc => doc.relatedVideoId === relatedVideoId)
    if (documentType) filtered = filtered.filter(doc => doc.documentType === documentType)
    if (level) filtered = filtered.filter(doc => doc.level === level)
    if (isActive !== undefined) filtered = filtered.filter(doc => doc.isActive === (isActive === 'true'))
    if (isVip !== undefined) filtered = filtered.filter(doc => doc.isVip === (isVip === 'true'))
    
    // Search functionality
    if (search) {
      const searchTerm = String(search).toLowerCase()
      filtered = filtered.filter(doc => 
        doc.title.toLowerCase().includes(searchTerm) ||
        doc.description?.toLowerCase().includes(searchTerm) ||
        doc.tags?.some(tag => tag.toLowerCase().includes(searchTerm))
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
 * Get single AI study document by ID
 * GET /api/custom/docs/:id
 */
router.get('/docs/:id', (req, res) => {
  try {
    const doc = aiDocs.find(d => d.id === req.params.id)
    if (!doc) {
      return res.status(404).json({ success: false, message: 'Document not found' })
    }
    res.json({ success: true, data: doc })
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: String(error) })
  }
})

/**
 * Create single or multiple AI study documents
 * POST /api/custom/docs
 */
router.post('/docs', (req, res) => {
  try {
    const isBatch = Array.isArray(req.body)
    
    if (isBatch) {
      const validation = batchAiStudyDocSchema.safeParse(req.body)
      if (!validation.success) {
        return res.status(400).json({ success: false, errors: validation.error.errors })
      }
      
      const newDocs = validation.data.map((doc, index) => ({
        id: `doc_${Date.now()}_${index}`,
        ...doc,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }))
      
      aiDocs.push(...newDocs)
      res.status(201).json({ 
        success: true, 
        message: `Successfully created ${newDocs.length} documents`,
        data: newDocs 
      })
    } else {
      const validation = aiStudyDocSchema.safeParse(req.body)
      if (!validation.success) {
        return res.status(400).json({ success: false, errors: validation.error.errors })
      }
      
      const newDoc = {
        id: `doc_${Date.now()}`,
        ...validation.data,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }
      
      aiDocs.push(newDoc)
      res.status(201).json({ 
        success: true, 
        message: 'Document created successfully',
        data: newDoc 
      })
    }
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: String(error) })
  }
})

/**
 * Update AI study document
 * PUT /api/custom/docs/:id
 */
router.put('/docs/:id', (req, res) => {
  try {
    const validation = updateAiStudyDocSchema.safeParse(req.body)
    if (!validation.success) {
      return res.status(400).json({ success: false, errors: validation.error.errors })
    }
    
    const index = aiDocs.findIndex(d => d.id === req.params.id)
    if (index === -1) {
      return res.status(404).json({ success: false, message: 'Document not found' })
    }
    
    aiDocs[index] = {
      ...aiDocs[index],
      ...validation.data,
      updatedAt: new Date().toISOString()
    }
    
    res.json({ 
      success: true, 
      message: 'Document updated successfully',
      data: aiDocs[index] 
    })
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: String(error) })
  }
})

/**
 * Delete AI study document
 * DELETE /api/custom/docs/:id
 */
router.delete('/docs/:id', (req, res) => {
  try {
    const index = aiDocs.findIndex(d => d.id === req.params.id)
    if (index === -1) {
      return res.status(404).json({ success: false, message: 'Document not found' })
    }
    
    const deletedDoc = aiDocs[index]
    aiDocs.splice(index, 1)
    
    res.json({ 
      success: true, 
      message: 'Document deleted successfully',
      data: { deletedId: req.params.id, deletedDoc } 
    })
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: String(error) })
  }
})

/**
 * Batch delete AI study documents
 * DELETE /api/custom/docs/batch
 */
router.delete('/docs/batch', (req, res) => {
  try {
    const { ids } = req.body
    if (!Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({ success: false, message: 'Invalid ids array' })
    }
    
    const deletedIds: string[] = []
    aiDocs = aiDocs.filter(doc => {
      if (ids.includes(doc.id)) {
        deletedIds.push(doc.id)
        return false
      }
      return true
    })
    
    res.json({ 
      success: true, 
      message: `Successfully deleted ${deletedIds.length} documents`,
      data: { deletedIds } 
    })
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: String(error) })
  }
})

// --- AI Q&A Routes ---

/**
 * Get AI Q&A with comprehensive filtering
 * GET /api/custom/qa?videoId=cv_123456&difficulty=medium
 */
router.get('/qa', (req, res) => {
  try {
    const {
      videoId,
      difficulty,
      isActive,
      search,
      page = 1,
      limit = 20,
      sortBy = 'timestamp',
      sortOrder = 'asc'
    } = req.query
    
    let filtered = [...aiQas]
    
    // Apply filters
    if (videoId) filtered = filtered.filter(qa => qa.videoId === videoId)
    if (difficulty) filtered = filtered.filter(qa => qa.difficulty === difficulty)
    if (isActive !== undefined) filtered = filtered.filter(qa => qa.isActive === (isActive === 'true'))
    
    // Search functionality
    if (search) {
      const searchTerm = String(search).toLowerCase()
      filtered = filtered.filter(qa => 
        qa.question.toLowerCase().includes(searchTerm) ||
        qa.explanation?.toLowerCase().includes(searchTerm)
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
 * Get single AI Q&A by ID
 * GET /api/custom/qa/:id
 */
router.get('/qa/:id', (req, res) => {
  try {
    const qa = aiQas.find(q => q.id === req.params.id)
    if (!qa) {
      return res.status(404).json({ success: false, message: 'Q&A not found' })
    }
    res.json({ success: true, data: qa })
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: String(error) })
  }
})

/**
 * Create single or multiple AI Q&A
 * POST /api/custom/qa
 */
router.post('/qa', (req, res) => {
  try {
    const isBatch = Array.isArray(req.body)
    
    if (isBatch) {
      const validation = batchAiQaSchema.safeParse(req.body)
      if (!validation.success) {
        return res.status(400).json({ success: false, errors: validation.error.errors })
      }
      
      const newQas = validation.data.map((qa, index) => ({
        id: `qa_${Date.now()}_${index}`,
        ...qa,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }))
      
      aiQas.push(...newQas)
      res.status(201).json({ 
        success: true, 
        message: `Successfully created ${newQas.length} Q&A items`,
        data: newQas 
      })
    } else {
      const validation = aiQaSchema.safeParse(req.body)
      if (!validation.success) {
        return res.status(400).json({ success: false, errors: validation.error.errors })
      }
      
      const newQa = {
        id: `qa_${Date.now()}`,
        ...validation.data,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }
      
      aiQas.push(newQa)
      res.status(201).json({ 
        success: true, 
        message: 'Q&A created successfully',
        data: newQa 
      })
    }
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: String(error) })
  }
})

/**
 * Update AI Q&A
 * PUT /api/custom/qa/:id
 */
router.put('/qa/:id', (req, res) => {
  try {
    const validation = updateAiQaSchema.safeParse(req.body)
    if (!validation.success) {
      return res.status(400).json({ success: false, errors: validation.error.errors })
    }
    
    const index = aiQas.findIndex(q => q.id === req.params.id)
    if (index === -1) {
      return res.status(404).json({ success: false, message: 'Q&A not found' })
    }
    
    aiQas[index] = {
      ...aiQas[index],
      ...validation.data,
      updatedAt: new Date().toISOString()
    }
    
    res.json({ 
      success: true, 
      message: 'Q&A updated successfully',
      data: aiQas[index] 
    })
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: String(error) })
  }
})

/**
 * Delete AI Q&A
 * DELETE /api/custom/qa/:id
 */
router.delete('/qa/:id', (req, res) => {
  try {
    const index = aiQas.findIndex(q => q.id === req.params.id)
    if (index === -1) {
      return res.status(404).json({ success: false, message: 'Q&A not found' })
    }
    
    const deletedQa = aiQas[index]
    aiQas.splice(index, 1)
    
    res.json({ 
      success: true, 
      message: 'Q&A deleted successfully',
      data: { deletedId: req.params.id, deletedQa } 
    })
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: String(error) })
  }
})

/**
 * Batch delete AI Q&A
 * DELETE /api/custom/qa/batch
 */
router.delete('/qa/batch', (req, res) => {
  try {
    const { ids } = req.body
    if (!Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({ success: false, message: 'Invalid ids array' })
    }
    
    const deletedIds: string[] = []
    aiQas = aiQas.filter(qa => {
      if (ids.includes(qa.id)) {
        deletedIds.push(qa.id)
        return false
      }
      return true
    })
    
    res.json({ 
      success: true, 
      message: `Successfully deleted ${deletedIds.length} Q&A items`,
      data: { deletedIds } 
    })
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: String(error) })
  }
})

/**
 * Get AI Q&A for video at specific timestamp
 * GET /api/custom/qa/video/:videoId/timestamp/:timestamp
 */
router.get('/qa/video/:videoId/timestamp/:timestamp', (req, res) => {
  try {
    const { videoId, timestamp } = req.params
    const targetTime = Number(timestamp)
    
    // Find all Q&A for this video
    const videoQas = aiQas.filter(qa => qa.videoId === videoId && qa.isActive)
    
    // Find the Q&A that is closest to the target timestamp
    let closestQa = null
    let minDiff = Infinity
    
    videoQas.forEach(qa => {
      const diff = Math.abs(qa.timestamp - targetTime)
      if (diff < minDiff) {
        minDiff = diff
        closestQa = qa
      }
    })
    
    res.json({ 
      success: true, 
      data: closestQa 
    })
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: String(error) })
  }
})

/**
 * Get video with all related content (documents, Q&A)
 * GET /api/custom/videos/:id/content
 */
router.get('/videos/:id/content', (req, res) => {
  try {
    const videoId = req.params.id
    
    // Get the video
    const video = customVideos.find(v => v.id === videoId)
    if (!video) {
      return res.status(404).json({ success: false, message: 'Video not found' })
    }
    
    // Get related documents
    const relatedDocs = aiDocs.filter(doc => doc.relatedVideoId === videoId && doc.isActive)
    
    // Get related Q&A
    const relatedQas = aiQas.filter(qa => qa.videoId === videoId && qa.isActive)
    
    res.json({ 
      success: true, 
      data: {
        video,
        relatedDocs,
        relatedQas
      } 
    })
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: String(error) })
  }
})

export default router
