
/**
 * Page Configuration API Routes
 * Enhanced software page management
 */
import { Router, type Request, type Response } from 'express'
import { z } from 'zod'

const router = Router()

// Enhanced Page Config Schema
const pageConfigSchema = z.object({
  pageId: z.string().min(2).max(50), // e.g. 'home', 'profile', 'about'
  config: z.record(z.any()), // JSON object for page configuration
  version: z.string().optional(),
  isActive: z.boolean().default(true),
  description: z.string().max(200).optional(),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional()
})

const updatePageConfigSchema = pageConfigSchema.partial()

// Enhanced Page Module Schema
const pageModuleSchema = z.object({
  moduleId: z.string().min(2).max(50),
  name: z.string().min(2).max(100),
  description: z.string().max(500).optional(),
  isEnabled: z.boolean().default(true),
  orderIndex: z.number().int().default(0),
  settings: z.record(z.any()).optional()
})

const updatePageModuleSchema = pageModuleSchema.partial()

// Enhanced Mock Data
let pageConfigs: any[] = [
  {
    id: 'page_1',
    pageId: 'home',
    config: {
      banners: [
        { id: 'banner_1', img: '/assets/banner1.jpg', link: '/course/1', alt: 'Course 1', isActive: true },
        { id: 'banner_2', img: '/assets/banner2.jpg', link: '/course/2', alt: 'Course 2', isActive: true }
      ],
      themeColor: '#4CAF50',
      backgroundColor: '#FFFFFF',
      fontFamily: 'Arial, sans-serif',
      fontSize: '16px'
    },
    isActive: true,
    description: 'Home page configuration',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: 'page_2',
    pageId: 'profile',
    config: {
      showPoints: true,
      showAchievements: true,
      showLearningStats: true
    },
    isActive: true,
    description: 'User profile page configuration',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  }
]

let pageModules: any[] = [
  {
    id: 'module_1',
    moduleId: 'ear',
    name: '磨耳朵',
    description: 'Ear grinding module for language learning',
    isEnabled: true,
    orderIndex: 1,
    settings: {
      showPopular: true,
      showNew: true,
      limit: 10
    }
  },
  {
    id: 'module_2',
    moduleId: 'sync',
    name: '同步课',
    description: 'Synchronized courses module',
    isEnabled: true,
    orderIndex: 2,
    settings: {
      showGrades: true,
      showSubjects: true
    }
  },
  {
    id: 'module_3',
    moduleId: 'custom',
    name: '定制课',
    description: 'Custom courses module',
    isEnabled: true,
    orderIndex: 3,
    settings: {
      showAICompanion: true,
      showCustomVideos: true
    }
  }
]

// --- Page Configuration Routes ---

/**
 * Get all page configurations
 * GET /api/page-config
 */
router.get('/', (req, res) => {
  try {
    const { isActive, search, page = 1, limit = 20 } = req.query
    
    let filtered = [...pageConfigs]
    
    // Apply filters
    if (isActive !== undefined) {
      filtered = filtered.filter(config => config.isActive === (isActive === 'true'))
    }
    if (search) {
      const searchTerm = String(search).toLowerCase()
      filtered = filtered.filter(config => 
        config.pageId.toLowerCase().includes(searchTerm) ||
        config.description?.toLowerCase().includes(searchTerm)
      )
    }
    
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
 * Get page configuration by pageId
 * GET /api/page-config/:pageId
 */
router.get('/:pageId', (req, res) => {
  try {
    const pageConfig = pageConfigs.find(config => config.pageId === req.params.pageId && config.isActive)
    if (!pageConfig) {
      return res.status(404).json({ success: false, message: 'Page configuration not found' })
    }
    res.json({ success: true, data: pageConfig })
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: String(error) })
  }
})

/**
 * Create page configuration
 * POST /api/page-config
 */
router.post('/', (req, res) => {
  try {
    const validation = pageConfigSchema.safeParse(req.body)
    if (!validation.success) {
      return res.status(400).json({ success: false, errors: validation.error.errors })
    }
    
    const newConfig = {
      id: `page_${Date.now()}`,
      ...validation.data,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }
    
    pageConfigs.push(newConfig)
    res.status(201).json({ 
      success: true, 
      message: 'Page configuration created successfully',
      data: newConfig 
    })
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: String(error) })
  }
})

/**
 * Update page configuration
 * PUT /api/page-config/:id
 */
router.put('/:id', (req, res) => {
  try {
    const validation = updatePageConfigSchema.safeParse(req.body)
    if (!validation.success) {
      return res.status(400).json({ success: false, errors: validation.error.errors })
    }
    
    const index = pageConfigs.findIndex(config => config.id === req.params.id)
    if (index === -1) {
      return res.status(404).json({ success: false, message: 'Page configuration not found' })
    }
    
    pageConfigs[index] = {
      ...pageConfigs[index],
      ...validation.data,
      updatedAt: new Date().toISOString()
    }
    
    res.json({ 
      success: true, 
      message: 'Page configuration updated successfully',
      data: pageConfigs[index] 
    })
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: String(error) })
  }
})

/**
 * Delete page configuration
 * DELETE /api/page-config/:id
 */
router.delete('/:id', (req, res) => {
  try {
    const index = pageConfigs.findIndex(config => config.id === req.params.id)
    if (index === -1) {
      return res.status(404).json({ success: false, message: 'Page configuration not found' })
    }
    
    const deletedConfig = pageConfigs[index]
    pageConfigs.splice(index, 1)
    
    res.json({ 
      success: true, 
      message: 'Page configuration deleted successfully',
      data: { deletedId: req.params.id, deletedConfig } 
    })
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: String(error) })
  }
})

// --- Page Module Routes ---

/**
 * Get all page modules
 * GET /api/page-config/modules
 */
router.get('/modules', (req, res) => {
  try {
    const { isEnabled, search, sortBy = 'orderIndex', sortOrder = 'asc' } = req.query
    
    let filtered = [...pageModules]
    
    // Apply filters
    if (isEnabled !== undefined) {
      filtered = filtered.filter(module => module.isEnabled === (isEnabled === 'true'))
    }
    if (search) {
      const searchTerm = String(search).toLowerCase()
      filtered = filtered.filter(module => 
        module.moduleId.toLowerCase().includes(searchTerm) ||
        module.name.toLowerCase().includes(searchTerm) ||
        module.description?.toLowerCase().includes(searchTerm)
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
 * Get page module by moduleId
 * GET /api/page-config/modules/:moduleId
 */
router.get('/modules/:moduleId', (req, res) => {
  try {
    const module = pageModules.find(m => m.moduleId === req.params.moduleId)
    if (!module) {
      return res.status(404).json({ success: false, message: 'Page module not found' })
    }
    res.json({ success: true, data: module })
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: String(error) })
  }
})

/**
 * Create page module
 * POST /api/page-config/modules
 */
router.post('/modules', (req, res) => {
  try {
    const validation = pageModuleSchema.safeParse(req.body)
    if (!validation.success) {
      return res.status(400).json({ success: false, errors: validation.error.errors })
    }
    
    const newModule = {
      id: `module_${Date.now()}`,
      ...validation.data,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }
    
    pageModules.push(newModule)
    res.status(201).json({ 
      success: true, 
      message: 'Page module created successfully',
      data: newModule 
    })
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: String(error) })
  }
})

/**
 * Update page module
 * PUT /api/page-config/modules/:id
 */
router.put('/modules/:id', (req, res) => {
  try {
    const validation = updatePageModuleSchema.safeParse(req.body)
    if (!validation.success) {
      return res.status(400).json({ success: false, errors: validation.error.errors })
    }
    
    const index = pageModules.findIndex(module => module.id === req.params.id)
    if (index === -1) {
      return res.status(404).json({ success: false, message: 'Page module not found' })
    }
    
    pageModules[index] = {
      ...pageModules[index],
      ...validation.data,
      updatedAt: new Date().toISOString()
    }
    
    res.json({ 
      success: true, 
      message: 'Page module updated successfully',
      data: pageModules[index] 
    })
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: String(error) })
  }
})

/**
 * Delete page module
 * DELETE /api/page-config/modules/:id
 */
router.delete('/modules/:id', (req, res) => {
  try {
    const index = pageModules.findIndex(module => module.id === req.params.id)
    if (index === -1) {
      return res.status(404).json({ success: false, message: 'Page module not found' })
    }
    
    const deletedModule = pageModules[index]
    pageModules.splice(index, 1)
    
    res.json({ 
      success: true, 
      message: 'Page module deleted successfully',
      data: { deletedId: req.params.id, deletedModule } 
    })
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: String(error) })
  }
})

/**
 * Get all enabled modules for a page
 * GET /api/page-config/:pageId/modules
 */
router.get('/:pageId/modules', (req, res) => {
  try {
    const { pageId } = req.params
    const pageConfig = pageConfigs.find(config => config.pageId === pageId && config.isActive)
    
    if (!pageConfig) {
      return res.status(404).json({ success: false, message: 'Page configuration not found' })
    }
    
    // Get enabled modules
    const enabledModules = pageModules.filter(module => module.isEnabled).sort((a, b) => a.orderIndex - b.orderIndex)
    
    res.json({ success: true, data: enabledModules })
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: String(error) })
  }
})

export default router
