
/**
 * Sync Study & Self Study (同步课/自选课) API Routes
 * Comprehensive management for directories, videos, and dialogues
 */
import { Router, type Request, type Response } from 'express'
import { z } from 'zod'

const router = Router()

// --- Enhanced Schemas ---

// Directories/Chapters Schema with comprehensive fields
const directorySchema = z.object({
  name: z.string().min(2).max(100),
  parentId: z.string().optional(), // for nested directories (max 3 levels)
  type: z.enum(['sync', 'self']), // sync study or self study
  grade: z.string().optional(), // e.g. "Grade 1", "Primary", "Middle"
  subject: z.string().optional(), // e.g. "English", "Math"
  description: z.string().max(500).optional(),
  coverUrl: z.string().url().optional(),
  level: z.enum(['beginner', 'intermediate', 'advanced']).default('beginner'),
  orderIndex: z.number().int().default(0), // For sorting
  isActive: z.boolean().default(true),
  isVip: z.boolean().default(false),
  pointsReward: z.number().int().default(0), // Points awarded for completion
})

const updateDirectorySchema = directorySchema.partial()
const batchDirectorySchema = z.array(directorySchema)

// Video Resource Schema with comprehensive fields
const syncVideoSchema = z.object({
  title: z.string().min(2).max(100),
  url: z.string().url(),
  directoryId: z.string(), // Link to directory
  coverUrl: z.string().url().optional(),
  duration: z.number().int().positive().optional(), // in seconds
  description: z.string().max(500).optional(),
  level: z.enum(['beginner', 'intermediate', 'advanced']).default('beginner'),
  isActive: z.boolean().default(true),
  isVip: z.boolean().default(false),
  orderIndex: z.number().int().default(0), // For sorting within directory
  pointsReward: z.number().int().default(0), // Points awarded for watching
  subtitlesUrl: z.string().url().optional(), // Subtitle file URL
  transcript: z.string().optional(), // Full transcript text
})

const updateSyncVideoSchema = syncVideoSchema.partial()
const batchSyncVideoSchema = z.array(syncVideoSchema)

// Dialogue Schema with comprehensive fields
const dialogueSchema = z.object({
  directoryId: z.string(),
  title: z.string().min(2).max(100).optional(),
  level: z.enum(['beginner', 'intermediate', 'advanced']).default('beginner'),
  content: z.array(z.object({
    role: z.string().min(1).max(20), // A, B, Teacher, Student, Narrator
    text: z.string().min(1).max(500),
    audioUrl: z.string().url().optional(),
    translation: z.string().optional(),
    duration: z.number().optional(), // Duration of this line in seconds
    orderIndex: z.number().int().default(0),
  })),
  isActive: z.boolean().default(true),
  isVip: z.boolean().default(false),
  orderIndex: z.number().int().default(0),
  pointsReward: z.number().int().default(0), // Points awarded for completing dialogue practice
})

const updateDialogueSchema = dialogueSchema.partial()
const batchDialogueSchema = z.array(dialogueSchema)

// --- Enhanced Mock Data ---
let directories: any[] = [
  {
    id: '1',
    name: 'Unit 1 Hello',
    type: 'sync',
    grade: '1',
    subject: 'English',
    description: 'Introduction to greetings',
    level: 'beginner',
    orderIndex: 1,
    isActive: true,
    isVip: false,
    pointsReward: 20,
    createdAt: '2024-01-01',
    updatedAt: '2024-01-01'
  }
]

let videos: any[] = []
let dialogues: any[] = []

// --- Helper Functions ---

// Get nested directories structure
const getNestedDirectories = (dirs: any[], parentId: string | undefined = undefined): any[] => {
  return dirs
    .filter(dir => dir.parentId === parentId)
    .sort((a, b) => a.orderIndex - b.orderIndex)
    .map(dir => ({
      ...dir,
      children: getNestedDirectories(dirs, dir.id)
    }))
}

// --- Directories Routes ---

/**
 * Get directories with optional nested structure
 * GET /api/sync/directories?type=sync&grade=1&nested=true
 */
router.get('/directories', (req, res) => {
  try {
    const { type, grade, subject, level, isActive, isVip, nested } = req.query
    let filtered = [...directories]
    
    // Apply filters
    if (type) filtered = filtered.filter(d => d.type === type)
    if (grade) filtered = filtered.filter(d => d.grade === grade)
    if (subject) filtered = filtered.filter(d => d.subject === subject)
    if (level) filtered = filtered.filter(d => d.level === level)
    if (isActive !== undefined) filtered = filtered.filter(d => d.isActive === (isActive === 'true'))
    if (isVip !== undefined) filtered = filtered.filter(d => d.isVip === (isVip === 'true'))
    
    if (nested === 'true') {
      // Return nested structure
      const nestedDirs = getNestedDirectories(filtered)
      res.json({ success: true, data: nestedDirs })
    } else {
      // Return flat structure with pagination
      const { page = 1, limit = 20, sortBy = 'orderIndex', sortOrder = 'asc' } = req.query
      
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
    }
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: String(error) })
  }
})

/**
 * Get single directory by ID
 * GET /api/sync/directories/:id
 */
router.get('/directories/:id', (req, res) => {
  try {
    const directory = directories.find(d => d.id === req.params.id)
    if (!directory) {
      return res.status(404).json({ success: false, message: 'Directory not found' })
    }
    res.json({ success: true, data: directory })
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: String(error) })
  }
})

/**
 * Create single or multiple directories
 * POST /api/sync/directories
 */
router.post('/directories', (req, res) => {
  try {
    const isBatch = Array.isArray(req.body)
    
    if (isBatch) {
      const validation = batchDirectorySchema.safeParse(req.body)
      if (!validation.success) {
        return res.status(400).json({ success: false, errors: validation.error.errors })
      }
      
      const newDirectories = validation.data.map((dir, index) => ({
        id: `dir_${Date.now()}_${index}`,
        ...dir,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }))
      
      directories.push(...newDirectories)
      res.status(201).json({ 
        success: true, 
        message: `Successfully created ${newDirectories.length} directories`,
        data: newDirectories 
      })
    } else {
      const validation = directorySchema.safeParse(req.body)
      if (!validation.success) {
        return res.status(400).json({ success: false, errors: validation.error.errors })
      }
      
      const newDirectory = {
        id: `dir_${Date.now()}`,
        ...validation.data,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }
      
      directories.push(newDirectory)
      res.status(201).json({ 
        success: true, 
        message: 'Directory created successfully',
        data: newDirectory 
      })
    }
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: String(error) })
  }
})

/**
 * Update directory
 * PUT /api/sync/directories/:id
 */
router.put('/directories/:id', (req, res) => {
  try {
    const validation = updateDirectorySchema.safeParse(req.body)
    if (!validation.success) {
      return res.status(400).json({ success: false, errors: validation.error.errors })
    }
    
    const index = directories.findIndex(d => d.id === req.params.id)
    if (index === -1) {
      return res.status(404).json({ success: false, message: 'Directory not found' })
    }
    
    directories[index] = {
      ...directories[index],
      ...validation.data,
      updatedAt: new Date().toISOString()
    }
    
    res.json({ 
      success: true, 
      message: 'Directory updated successfully',
      data: directories[index] 
    })
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: String(error) })
  }
})

/**
 * Delete directory
 * DELETE /api/sync/directories/:id
 */
router.delete('/directories/:id', (req, res) => {
  try {
    const index = directories.findIndex(d => d.id === req.params.id)
    if (index === -1) {
      return res.status(404).json({ success: false, message: 'Directory not found' })
    }
    
    // Check if directory has children
    const hasChildren = directories.some(d => d.parentId === req.params.id)
    if (hasChildren) {
      return res.status(400).json({ 
        success: false, 
        message: 'Cannot delete directory with children. Please delete children first.' 
      })
    }
    
    // Check if directory has videos or dialogues
    const hasVideos = videos.some(v => v.directoryId === req.params.id)
    const hasDialogues = dialogues.some(d => d.directoryId === req.params.id)
    
    if (hasVideos || hasDialogues) {
      return res.status(400).json({ 
        success: false, 
        message: 'Cannot delete directory with associated content. Please remove videos and dialogues first.' 
      })
    }
    
    const deletedDirectory = directories[index]
    directories.splice(index, 1)
    
    res.json({ 
      success: true, 
      message: 'Directory deleted successfully',
      data: { deletedId: req.params.id, deletedDirectory } 
    })
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: String(error) })
  }
})

// --- Videos Routes ---

/**
 * Get videos with comprehensive filtering
 * GET /api/sync/videos?directoryId=1&isVip=false&level=beginner
 */
router.get('/videos', (req, res) => {
  try {
    const {
      directoryId,
      type = 'all',
      level,
      isActive,
      isVip,
      search,
      page = 1,
      limit = 20,
      sortBy = 'orderIndex',
      sortOrder = 'asc'
    } = req.query
    
    let filtered = [...videos]
    
    // Apply filters
    if (directoryId) filtered = filtered.filter(v => v.directoryId === directoryId)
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
 * Get single video by ID
 * GET /api/sync/videos/:id
 */
router.get('/videos/:id', (req, res) => {
  try {
    const video = videos.find(v => v.id === req.params.id)
    if (!video) {
      return res.status(404).json({ success: false, message: 'Video not found' })
    }
    res.json({ success: true, data: video })
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: String(error) })
  }
})

/**
 * Create single or multiple videos
 * POST /api/sync/videos
 */
router.post('/videos', (req, res) => {
  try {
    const isBatch = Array.isArray(req.body)
    
    if (isBatch) {
      const validation = batchSyncVideoSchema.safeParse(req.body)
      if (!validation.success) {
        return res.status(400).json({ success: false, errors: validation.error.errors })
      }
      
      const newVideos = validation.data.map((video, index) => ({
        id: `vid_${Date.now()}_${index}`,
        ...video,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }))
      
      videos.push(...newVideos)
      
      res.status(201).json({ 
        success: true, 
        message: `Successfully created ${newVideos.length} videos`,
        data: newVideos 
      })
    } else {
      const validation = syncVideoSchema.safeParse(req.body)
      if (!validation.success) {
        return res.status(400).json({ success: false, errors: validation.error.errors })
      }
      
      const newVideo = {
        id: `vid_${Date.now()}`,
        ...validation.data,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }
      
      videos.push(newVideo)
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
 * Update video
 * PUT /api/sync/videos/:id
 */
router.put('/videos/:id', (req, res) => {
  try {
    const validation = updateSyncVideoSchema.safeParse(req.body)
    if (!validation.success) {
      return res.status(400).json({ success: false, errors: validation.error.errors })
    }
    
    const index = videos.findIndex(v => v.id === req.params.id)
    if (index === -1) {
      return res.status(404).json({ success: false, message: 'Video not found' })
    }
    
    videos[index] = {
      ...videos[index],
      ...validation.data,
      updatedAt: new Date().toISOString()
    }
    
    res.json({ 
      success: true, 
      message: 'Video updated successfully',
      data: videos[index] 
    })
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: String(error) })
  }
})

/**
 * Delete video
 * DELETE /api/sync/videos/:id
 */
router.delete('/videos/:id', (req, res) => {
  try {
    const index = videos.findIndex(v => v.id === req.params.id)
    if (index === -1) {
      return res.status(404).json({ success: false, message: 'Video not found' })
    }
    
    const deletedVideo = videos[index]
    videos.splice(index, 1)
    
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
 * Batch delete videos
 * DELETE /api/sync/videos/batch
 */
router.delete('/videos/batch', (req, res) => {
  try {
    const { ids } = req.body
    if (!Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({ success: false, message: 'Invalid ids array' })
    }
    
    const deletedIds: string[] = []
    videos = videos.filter(v => {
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

// --- Dialogues Routes ---

/**
 * Get dialogues with comprehensive filtering
 * GET /api/sync/dialogues?directoryId=1&level=beginner
 */
router.get('/dialogues', (req, res) => {
  try {
    const {
      directoryId,
      level,
      isActive,
      isVip,
      search,
      page = 1,
      limit = 20,
      sortBy = 'orderIndex',
      sortOrder = 'asc'
    } = req.query
    
    let filtered = [...dialogues]
    
    // Apply filters
    if (directoryId) filtered = filtered.filter(d => d.directoryId === directoryId)
    if (level) filtered = filtered.filter(d => d.level === level)
    if (isActive !== undefined) filtered = filtered.filter(d => d.isActive === (isActive === 'true'))
    if (isVip !== undefined) filtered = filtered.filter(d => d.isVip === (isVip === 'true'))
    
    // Search functionality
    if (search) {
      const searchTerm = String(search).toLowerCase()
      filtered = filtered.filter(d => 
        d.title?.toLowerCase().includes(searchTerm) ||
        d.content.some(line => line.text.toLowerCase().includes(searchTerm))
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
 * Get single dialogue by ID
 * GET /api/sync/dialogues/:id
 */
router.get('/dialogues/:id', (req, res) => {
  try {
    const dialogue = dialogues.find(d => d.id === req.params.id)
    if (!dialogue) {
      return res.status(404).json({ success: false, message: 'Dialogue not found' })
    }
    res.json({ success: true, data: dialogue })
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: String(error) })
  }
})

/**
 * Create single or multiple dialogues
 * POST /api/sync/dialogues
 */
router.post('/dialogues', (req, res) => {
  try {
    const isBatch = Array.isArray(req.body)
    
    if (isBatch) {
      const validation = batchDialogueSchema.safeParse(req.body)
      if (!validation.success) {
        return res.status(400).json({ success: false, errors: validation.error.errors })
      }
      
      const newDialogues = validation.data.map((dialogue, index) => ({
        id: `dia_${Date.now()}_${index}`,
        ...dialogue,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }))
      
      dialogues.push(...newDialogues)
      
      res.status(201).json({ 
        success: true, 
        message: `Successfully created ${newDialogues.length} dialogues`,
        data: newDialogues 
      })
    } else {
      const validation = dialogueSchema.safeParse(req.body)
      if (!validation.success) {
        return res.status(400).json({ success: false, errors: validation.error.errors })
      }
      
      // Auto-assign orderIndex if not provided
      const processedContent = validation.data.content.map((line, index) => ({
        ...line,
        orderIndex: line.orderIndex !== undefined ? line.orderIndex : index
      }))
      
      const newDialogue = {
        id: `dia_${Date.now()}`,
        ...validation.data,
        content: processedContent,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }
      
      dialogues.push(newDialogue)
      res.status(201).json({ 
        success: true, 
        message: 'Dialogue created successfully',
        data: newDialogue 
      })
    }
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: String(error) })
  }
})

/**
 * Update dialogue
 * PUT /api/sync/dialogues/:id
 */
router.put('/dialogues/:id', (req, res) => {
  try {
    const validation = updateDialogueSchema.safeParse(req.body)
    if (!validation.success) {
      return res.status(400).json({ success: false, errors: validation.error.errors })
    }
    
    const index = dialogues.findIndex(d => d.id === req.params.id)
    if (index === -1) {
      return res.status(404).json({ success: false, message: 'Dialogue not found' })
    }
    
    // Process content if provided
    let processedContent = dialogues[index].content
    if (validation.data.content) {
      processedContent = validation.data.content.map((line, index) => ({
        ...line,
        orderIndex: line.orderIndex !== undefined ? line.orderIndex : index
      }))
    }
    
    dialogues[index] = {
      ...dialogues[index],
      ...validation.data,
      content: processedContent,
      updatedAt: new Date().toISOString()
    }
    
    res.json({ 
      success: true, 
      message: 'Dialogue updated successfully',
      data: dialogues[index] 
    })
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: String(error) })
  }
})

/**
 * Delete dialogue
 * DELETE /api/sync/dialogues/:id
 */
router.delete('/dialogues/:id', (req, res) => {
  try {
    const index = dialogues.findIndex(d => d.id === req.params.id)
    if (index === -1) {
      return res.status(404).json({ success: false, message: 'Dialogue not found' })
    }
    
    const deletedDialogue = dialogues[index]
    dialogues.splice(index, 1)
    
    res.json({ 
      success: true, 
      message: 'Dialogue deleted successfully',
      data: { deletedId: req.params.id, deletedDialogue } 
    })
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: String(error) })
  }
})

/**
 * Batch delete dialogues
 * DELETE /api/sync/dialogues/batch
 */
router.delete('/dialogues/batch', (req, res) => {
  try {
    const { ids } = req.body
    if (!Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({ success: false, message: 'Invalid ids array' })
    }
    
    const deletedIds: string[] = []
    dialogues = dialogues.filter(d => {
      if (ids.includes(d.id)) {
        deletedIds.push(d.id)
        return false
      }
      return true
    })
    
    res.json({ 
      success: true, 
      message: `Successfully deleted ${deletedIds.length} dialogues`,
      data: { deletedIds } 
    })
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: String(error) })
  }
})

/**
 * Get directory content statistics
 * GET /api/sync/directories/:id/stats
 */
router.get('/directories/:id/stats', (req, res) => {
  try {
    const directoryId = req.params.id
    
    // Check if directory exists
    const directory = directories.find(d => d.id === directoryId)
    if (!directory) {
      return res.status(404).json({ success: false, message: 'Directory not found' })
    }
    
    // Calculate statistics
    const stats = {
      directoryId,
      directoryName: directory.name,
      videoCount: videos.filter(v => v.directoryId === directoryId && v.isActive).length,
      dialogueCount: dialogues.filter(d => d.directoryId === directoryId && d.isActive).length,
      totalContentItems: videos.filter(v => v.directoryId === directoryId).length + 
                        dialogues.filter(d => d.directoryId === directoryId).length,
      vipContentCount: videos.filter(v => v.directoryId === directoryId && v.isVip).length + 
                      dialogues.filter(d => d.directoryId === directoryId && d.isVip).length,
      totalPointsReward: videos.filter(v => v.directoryId === directoryId).reduce((sum, v) => sum + (v.pointsReward || 0), 0) +
                        dialogues.filter(d => d.directoryId === directoryId).reduce((sum, d) => sum + (d.pointsReward || 0), 0)
    }
    
    res.json({ success: true, data: stats })
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: String(error) })
  }
})

export default router
