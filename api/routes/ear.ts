
/**
 * Ear Grinding (磨耳朵) API Routes
 * Handle comprehensive video/audio resources for ear grinding module
 */
import { Router, type Request, type Response } from 'express'
import { z } from 'zod'

const router = Router()

// Enhanced Schema with more comprehensive fields
const earResourceSchema = z.object({
  title: z.string().min(2).max(100),
  type: z.enum(['video', 'audio']),
  url: z.string().url(),
  coverUrl: z.string().url().optional(),
  duration: z.number().int().positive().optional(), // in seconds
  category: z.string().min(1).optional(),
  subCategory: z.string().optional(),
  tags: z.array(z.string().min(1)).optional(),
  description: z.string().max(500).optional(),
  level: z.enum(['beginner', 'intermediate', 'advanced']).default('beginner'),
  targetAge: z.string().optional(), // e.g., "3-6", "7-12"
  isActive: z.boolean().default(true),
  isVip: z.boolean().default(false), // VIP-only content
  orderIndex: z.number().int().default(0), // For sorting
  pointsReward: z.number().int().default(0), // Points awarded for completion
})

const batchEarResourceSchema = z.array(earResourceSchema)

const updateEarResourceSchema = earResourceSchema.partial()

// Enhanced Mock Data
let earResources: any[] = [
  {
    id: '1',
    title: 'Happy Birthday Song',
    type: 'audio',
    url: 'https://example.com/audio/birthday.mp3',
    coverUrl: 'https://example.com/covers/birthday.jpg',
    duration: 120,
    category: 'nursery_rhymes',
    subCategory: 'birthday',
    tags: ['birthday', 'song'],
    description: 'Classic birthday song for kids',
    level: 'beginner',
    targetAge: '3-6',
    isActive: true,
    isVip: false,
    orderIndex: 1,
    pointsReward: 10,
    createdAt: '2024-01-01',
    updatedAt: '2024-01-01'
  },
  {
    id: '2',
    title: 'English Alphabet Video',
    type: 'video',
    url: 'https://example.com/videos/alphabet.mp4',
    coverUrl: 'https://example.com/covers/alphabet.jpg',
    duration: 180,
    category: 'basics',
    subCategory: 'alphabet',
    tags: ['alphabet', 'video'],
    description: 'Learn English alphabet with colorful animations',
    level: 'beginner',
    targetAge: '3-6',
    isActive: true,
    isVip: false,
    orderIndex: 2,
    pointsReward: 15,
    createdAt: '2024-01-02',
    updatedAt: '2024-01-02'
  }
]

// Get all categories
let categories = ['nursery_rhymes', 'basics', 'stories', 'songs', 'dialogues', 'phonics']

/**
 * Get categories
 * GET /api/ear/categories
 */
router.get('/categories', async (req: Request, res: Response) => {
  try {
    res.json({
      success: true,
      data: categories
    })
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error' })
  }
})

/**
 * Get resources with comprehensive filtering and pagination
 * GET /api/ear
 */
router.get('/', async (req: Request, res: Response) => {
  try {
    const {
      type,
      category,
      subCategory,
      level,
      isVip,
      isActive,
      search,
      page = 1,
      limit = 20,
      sortBy = 'orderIndex',
      sortOrder = 'asc'
    } = req.query
    
    let filtered = [...earResources]
    
    // Apply filters
    if (type) filtered = filtered.filter(r => r.type === type)
    if (category) filtered = filtered.filter(r => r.category === category)
    if (subCategory) filtered = filtered.filter(r => r.subCategory === subCategory)
    if (level) filtered = filtered.filter(r => r.level === level)
    if (isVip !== undefined) filtered = filtered.filter(r => r.isVip === (isVip === 'true'))
    if (isActive !== undefined) filtered = filtered.filter(r => r.isActive === (isActive === 'true'))
    
    // Search functionality
    if (search) {
      const searchTerm = String(search).toLowerCase()
      filtered = filtered.filter(r => 
        r.title.toLowerCase().includes(searchTerm) ||
        r.description?.toLowerCase().includes(searchTerm) ||
        r.tags?.some(tag => tag.toLowerCase().includes(searchTerm)) ||
        r.category?.toLowerCase().includes(searchTerm)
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
 * Get single resource by ID
 * GET /api/ear/:id
 */
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const resource = earResources.find(r => r.id === req.params.id)
    if (!resource) {
      return res.status(404).json({ success: false, message: 'Resource not found' })
    }
    res.json({ success: true, data: resource })
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: String(error) })
  }
})

/**
 * Add single resource
 * POST /api/ear
 */
router.post('/', async (req: Request, res: Response) => {
  try {
    // Check if batch or single
    const isBatch = Array.isArray(req.body)
    
    if (isBatch) {
       const validation = batchEarResourceSchema.safeParse(req.body)
       if (!validation.success) {
         return res.status(400).json({ success: false, errors: validation.error.errors })
       }
       
       const newItems = validation.data.map((item, index) => ({
         id: `ear_${Date.now()}_${index}`,
         ...item,
         createdAt: new Date().toISOString(),
         updatedAt: new Date().toISOString()
       }))
       
       earResources.push(...newItems)
       
       res.status(201).json({ 
         success: true, 
         message: `Successfully added ${newItems.length} items`, 
         data: newItems 
       })
    } else {
       const validation = earResourceSchema.safeParse(req.body)
       if (!validation.success) {
         return res.status(400).json({ success: false, errors: validation.error.errors })
       }
       
       const newItem = {
         id: `ear_${Date.now()}`,
         ...validation.data,
         createdAt: new Date().toISOString(),
         updatedAt: new Date().toISOString()
       }
       
       earResources.push(newItem)
       res.status(201).json({ 
         success: true, 
         message: 'Resource added successfully', 
         data: newItem 
       })
    }
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: String(error) })
  }
})

/**
 * Update resource
 * PUT /api/ear/:id
 */
router.put('/:id', async (req: Request, res: Response) => {
  try {
    const validation = updateEarResourceSchema.safeParse(req.body)
    if (!validation.success) {
      return res.status(400).json({ success: false, errors: validation.error.errors })
    }
    
    const index = earResources.findIndex(r => r.id === req.params.id)
    if (index === -1) {
      return res.status(404).json({ success: false, message: 'Resource not found' })
    }
    
    earResources[index] = {
      ...earResources[index],
      ...validation.data,
      updatedAt: new Date().toISOString()
    }
    
    res.json({ 
      success: true, 
      message: 'Resource updated successfully', 
      data: earResources[index] 
    })
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: String(error) })
  }
})

/**
 * Delete resource
 * DELETE /api/ear/:id
 */
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const index = earResources.findIndex(r => r.id === req.params.id)
    if (index === -1) {
      return res.status(404).json({ success: false, message: 'Resource not found' })
    }
    
    const deletedResource = earResources[index]
    earResources.splice(index, 1)
    
    res.json({ 
      success: true, 
      message: 'Resource deleted successfully',
      data: { deletedId: req.params.id, deletedResource } 
    })
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: String(error) })
  }
})

/**
 * Batch delete resources
 * DELETE /api/ear/batch
 */
router.delete('/batch', async (req: Request, res: Response) => {
  try {
    const { ids } = req.body
    if (!Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({ success: false, message: 'Invalid ids array' })
    }
    
    const deletedIds: string[] = []
    earResources = earResources.filter(r => {
      if (ids.includes(r.id)) {
        deletedIds.push(r.id)
        return false
      }
      return true
    })
    
    res.json({ 
      success: true, 
      message: `Successfully deleted ${deletedIds.length} resources`,
      data: { deletedIds } 
    })
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: String(error) })
  }
})

/**
 * Get resource statistics
 * GET /api/ear/stats
 */
router.get('/stats', async (req: Request, res: Response) => {
  try {
    const stats = {
      total: earResources.length,
      active: earResources.filter(r => r.isActive).length,
      vip: earResources.filter(r => r.isVip).length,
      videos: earResources.filter(r => r.type === 'video').length,
      audios: earResources.filter(r => r.type === 'audio').length,
      byCategory: earResources.reduce((acc, r) => {
        acc[r.category || 'uncategorized'] = (acc[r.category || 'uncategorized'] || 0) + 1
        return acc
      }, {} as Record<string, number>),
      byLevel: earResources.reduce((acc, r) => {
        acc[r.level] = (acc[r.level] || 0) + 1
        return acc
      }, {} as Record<string, number>)
    }
    
    res.json({ success: true, data: stats })
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: String(error) })
  }
})

export default router
