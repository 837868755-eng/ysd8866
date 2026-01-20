
/**
 * Scoring Management (评分页面管理) API Routes
 * Comprehensive management for scoring feedback including stickers, audio praise, and patterns
 */
import { Router, type Request, type Response } from 'express'
import { z } from 'zod'

const router = Router()

// --- Enhanced Schemas ---

// Scoring Asset Schema with comprehensive fields
const scoringAssetSchema = z.object({
  name: z.string().min(2).max(100),
  type: z.enum(['sticker', 'audio', 'text']),
  url: z.string().url().optional(), // For stickers and audio
  content: z.string().optional(), // For text feedback
  triggerScore: z.number().min(0).max(100).optional(), // Show if score >= this value
  maxScore: z.number().min(0).max(100).optional(), // Show if score <= this value
  category: z.enum(['praise', 'encouragement', 'neutral', 'improvement']).default('praise'),
  emotion: z.enum(['happy', 'excited', 'supportive', 'neutral', 'constructive']).default('happy'),
  level: z.enum(['beginner', 'intermediate', 'advanced']).optional(),
  language: z.enum(['zh-CN', 'en-US', 'zh-TW']).default('zh-CN'),
  isActive: z.boolean().default(true),
  isVip: z.boolean().default(false),
  orderIndex: z.number().int().default(0),
})

const updateScoringAssetSchema = scoringAssetSchema.partial()
const batchScoringAssetSchema = z.array(scoringAssetSchema)

// Scoring Pattern Schema
const scoringPatternSchema = z.object({
  name: z.string().min(2).max(100),
  description: z.string().max(500).optional(),
  patternType: z.enum(['scoreRange', 'activityType', 'userLevel']),
  criteria: z.object({
    minScore: z.number().min(0).max(100).optional(),
    maxScore: z.number().min(0).max(100).optional(),
    activityType: z.string().optional(),
    userLevel: z.string().optional(),
  }),
  assetIds: z.array(z.string()), // Associated asset IDs
  isActive: z.boolean().default(true),
  orderIndex: z.number().int().default(0),
})

const updateScoringPatternSchema = scoringPatternSchema.partial()
const batchScoringPatternSchema = z.array(scoringPatternSchema)

// Enhanced Mock Data
let scoringAssets: any[] = [
  {
    id: 'sc_1', 
    name: 'Excellent Sticker', 
    type: 'sticker', 
    url: '/assets/stickers/excellent.png', 
    triggerScore: 95, 
    category: 'praise',
    emotion: 'excited',
    language: 'zh-CN',
    isActive: true,
    createdAt: '2024-01-01',
    updatedAt: '2024-01-01'
  },
  {
    id: 'sc_2', 
    name: 'Great Job Audio', 
    type: 'audio', 
    url: '/assets/audio/good_job.mp3', 
    triggerScore: 85, 
    category: 'praise',
    emotion: 'happy',
    language: 'zh-CN',
    isActive: true,
    createdAt: '2024-01-01',
    updatedAt: '2024-01-01'
  },
  {
    id: 'sc_3', 
    name: 'Good Try Text', 
    type: 'text', 
    content: 'Good try! Keep practicing to improve!', 
    triggerScore: 60,
    maxScore: 84,
    category: 'encouragement',
    emotion: 'supportive',
    language: 'en-US',
    isActive: true,
    createdAt: '2024-01-01',
    updatedAt: '2024-01-01'
  }
]

let scoringPatterns: any[] = []

// --- Scoring Assets Routes ---

/**
 * Get scoring assets with comprehensive filtering
 * GET /api/scoring/assets?type=sticker&category=praise&triggerScore=80
 */
router.get('/assets', (req, res) => {
  try {
    const {
      type,
      category,
      emotion,
      language,
      isActive,
      isVip,
      triggerScore,
      search,
      page = 1,
      limit = 20,
      sortBy = 'orderIndex',
      sortOrder = 'asc'
    } = req.query
    
    let filtered = [...scoringAssets]
    
    // Apply filters
    if (type) filtered = filtered.filter(asset => asset.type === type)
    if (category) filtered = filtered.filter(asset => asset.category === category)
    if (emotion) filtered = filtered.filter(asset => asset.emotion === emotion)
    if (language) filtered = filtered.filter(asset => asset.language === language)
    if (isActive !== undefined) filtered = filtered.filter(asset => asset.isActive === (isActive === 'true'))
    if (isVip !== undefined) filtered = filtered.filter(asset => asset.isVip === (isVip === 'true'))
    if (triggerScore) {
      const score = Number(triggerScore)
      filtered = filtered.filter(asset => 
        (!asset.triggerScore || asset.triggerScore <= score) &&
        (!asset.maxScore || asset.maxScore >= score)
      )
    }
    
    // Search functionality
    if (search) {
      const searchTerm = String(search).toLowerCase()
      filtered = filtered.filter(asset => 
        asset.name.toLowerCase().includes(searchTerm) ||
        asset.content?.toLowerCase().includes(searchTerm)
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
 * Get single scoring asset by ID
 * GET /api/scoring/assets/:id
 */
router.get('/assets/:id', (req, res) => {
  try {
    const asset = scoringAssets.find(a => a.id === req.params.id)
    if (!asset) {
      return res.status(404).json({ success: false, message: 'Asset not found' })
    }
    res.json({ success: true, data: asset })
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: String(error) })
  }
})

/**
 * Create single or multiple scoring assets
 * POST /api/scoring/assets
 */
router.post('/assets', (req, res) => {
  try {
    const isBatch = Array.isArray(req.body)
    
    if (isBatch) {
      const validation = batchScoringAssetSchema.safeParse(req.body)
      if (!validation.success) {
        return res.status(400).json({ success: false, errors: validation.error.errors })
      }
      
      const newAssets = validation.data.map((asset, index) => ({
        id: `sc_${Date.now()}_${index}`,
        ...asset,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }))
      
      scoringAssets.push(...newAssets)
      res.status(201).json({ 
        success: true, 
        message: `Successfully created ${newAssets.length} assets`,
        data: newAssets 
      })
    } else {
      const validation = scoringAssetSchema.safeParse(req.body)
      if (!validation.success) {
        return res.status(400).json({ success: false, errors: validation.error.errors })
      }
      
      const newAsset = {
        id: `sc_${Date.now()}`,
        ...validation.data,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }
      
      scoringAssets.push(newAsset)
      res.status(201).json({ 
        success: true, 
        message: 'Asset created successfully',
        data: newAsset 
      })
    }
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: String(error) })
  }
})

/**
 * Update scoring asset
 * PUT /api/scoring/assets/:id
 */
router.put('/assets/:id', (req, res) => {
  try {
    const validation = updateScoringAssetSchema.safeParse(req.body)
    if (!validation.success) {
      return res.status(400).json({ success: false, errors: validation.error.errors })
    }
    
    const index = scoringAssets.findIndex(asset => asset.id === req.params.id)
    if (index === -1) {
      return res.status(404).json({ success: false, message: 'Asset not found' })
    }
    
    scoringAssets[index] = {
      ...scoringAssets[index],
      ...validation.data,
      updatedAt: new Date().toISOString()
    }
    
    res.json({ 
      success: true, 
      message: 'Asset updated successfully',
      data: scoringAssets[index] 
    })
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: String(error) })
  }
})

/**
 * Delete scoring asset
 * DELETE /api/scoring/assets/:id
 */
router.delete('/assets/:id', (req, res) => {
  try {
    const index = scoringAssets.findIndex(asset => asset.id === req.params.id)
    if (index === -1) {
      return res.status(404).json({ success: false, message: 'Asset not found' })
    }
    
    // Check if asset is used in any patterns
    const isUsedInPatterns = scoringPatterns.some(pattern => pattern.assetIds.includes(req.params.id))
    if (isUsedInPatterns) {
      return res.status(400).json({ 
        success: false, 
        message: 'Cannot delete asset that is used in scoring patterns' 
      })
    }
    
    const deletedAsset = scoringAssets[index]
    scoringAssets.splice(index, 1)
    
    res.json({ 
      success: true, 
      message: 'Asset deleted successfully',
      data: { deletedId: req.params.id, deletedAsset } 
    })
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: String(error) })
  }
})

/**
 * Batch delete scoring assets
 * DELETE /api/scoring/assets/batch
 */
router.delete('/assets/batch', (req, res) => {
  try {
    const { ids } = req.body
    if (!Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({ success: false, message: 'Invalid ids array' })
    }
    
    // Check if any assets are used in patterns
    const assetsInUse: string[] = []
    ids.forEach(id => {
      if (scoringPatterns.some(pattern => pattern.assetIds.includes(id))) {
        assetsInUse.push(id)
      }
    })
    
    if (assetsInUse.length > 0) {
      return res.status(400).json({ 
        success: false, 
        message: `Cannot delete assets used in patterns: ${assetsInUse.join(', ')}` 
      })
    }
    
    const deletedIds: string[] = []
    scoringAssets = scoringAssets.filter(asset => {
      if (ids.includes(asset.id)) {
        deletedIds.push(asset.id)
        return false
      }
      return true
    })
    
    res.json({ 
      success: true, 
      message: `Successfully deleted ${deletedIds.length} assets`,
      data: { deletedIds } 
    })
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: String(error) })
  }
})

// --- Scoring Patterns Routes ---

/**
 * Get scoring patterns with comprehensive filtering
 * GET /api/scoring/patterns
 */
router.get('/patterns', (req, res) => {
  try {
    const {
      patternType,
      isActive,
      search,
      page = 1,
      limit = 20,
      sortBy = 'orderIndex',
      sortOrder = 'asc'
    } = req.query
    
    let filtered = [...scoringPatterns]
    
    // Apply filters
    if (patternType) filtered = filtered.filter(pattern => pattern.patternType === patternType)
    if (isActive !== undefined) filtered = filtered.filter(pattern => pattern.isActive === (isActive === 'true'))
    
    // Search functionality
    if (search) {
      const searchTerm = String(search).toLowerCase()
      filtered = filtered.filter(pattern => 
        pattern.name.toLowerCase().includes(searchTerm) ||
        pattern.description?.toLowerCase().includes(searchTerm)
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
 * Get single scoring pattern by ID
 * GET /api/scoring/patterns/:id
 */
router.get('/patterns/:id', (req, res) => {
  try {
    const pattern = scoringPatterns.find(p => p.id === req.params.id)
    if (!pattern) {
      return res.status(404).json({ success: false, message: 'Pattern not found' })
    }
    
    // Include full asset details
    const patternWithAssets = {
      ...pattern,
      assets: scoringAssets.filter(asset => pattern.assetIds.includes(asset.id))
    }
    
    res.json({ success: true, data: patternWithAssets })
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: String(error) })
  }
})

/**
 * Create single or multiple scoring patterns
 * POST /api/scoring/patterns
 */
router.post('/patterns', (req, res) => {
  try {
    const isBatch = Array.isArray(req.body)
    
    if (isBatch) {
      const validation = batchScoringPatternSchema.safeParse(req.body)
      if (!validation.success) {
        return res.status(400).json({ success: false, errors: validation.error.errors })
      }
      
      const newPatterns = validation.data.map((pattern, index) => ({
        id: `pattern_${Date.now()}_${index}`,
        ...pattern,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }))
      
      scoringPatterns.push(...newPatterns)
      res.status(201).json({ 
        success: true, 
        message: `Successfully created ${newPatterns.length} patterns`,
        data: newPatterns 
      })
    } else {
      const validation = scoringPatternSchema.safeParse(req.body)
      if (!validation.success) {
        return res.status(400).json({ success: false, errors: validation.error.errors })
      }
      
      // Validate that all asset IDs exist
      const invalidAssetIds = validation.data.assetIds.filter(id => 
        !scoringAssets.some(asset => asset.id === id)
      )
      
      if (invalidAssetIds.length > 0) {
        return res.status(400).json({ 
          success: false, 
          message: `Invalid asset IDs: ${invalidAssetIds.join(', ')}` 
        })
      }
      
      const newPattern = {
        id: `pattern_${Date.now()}`,
        ...validation.data,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }
      
      scoringPatterns.push(newPattern)
      res.status(201).json({ 
        success: true, 
        message: 'Pattern created successfully',
        data: newPattern 
      })
    }
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: String(error) })
  }
})

/**
 * Update scoring pattern
 * PUT /api/scoring/patterns/:id
 */
router.put('/patterns/:id', (req, res) => {
  try {
    const validation = updateScoringPatternSchema.safeParse(req.body)
    if (!validation.success) {
      return res.status(400).json({ success: false, errors: validation.error.errors })
    }
    
    const index = scoringPatterns.findIndex(pattern => pattern.id === req.params.id)
    if (index === -1) {
      return res.status(404).json({ success: false, message: 'Pattern not found' })
    }
    
    // Validate asset IDs if provided
    if (validation.data.assetIds) {
      const invalidAssetIds = validation.data.assetIds.filter(id => 
        !scoringAssets.some(asset => asset.id === id)
      )
      
      if (invalidAssetIds.length > 0) {
        return res.status(400).json({ 
          success: false, 
          message: `Invalid asset IDs: ${invalidAssetIds.join(', ')}` 
        })
      }
    }
    
    scoringPatterns[index] = {
      ...scoringPatterns[index],
      ...validation.data,
      updatedAt: new Date().toISOString()
    }
    
    res.json({ 
      success: true, 
      message: 'Pattern updated successfully',
      data: scoringPatterns[index] 
    })
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: String(error) })
  }
})

/**
 * Delete scoring pattern
 * DELETE /api/scoring/patterns/:id
 */
router.delete('/patterns/:id', (req, res) => {
  try {
    const index = scoringPatterns.findIndex(pattern => pattern.id === req.params.id)
    if (index === -1) {
      return res.status(404).json({ success: false, message: 'Pattern not found' })
    }
    
    const deletedPattern = scoringPatterns[index]
    scoringPatterns.splice(index, 1)
    
    res.json({ 
      success: true, 
      message: 'Pattern deleted successfully',
      data: { deletedId: req.params.id, deletedPattern } 
    })
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: String(error) })
  }
})

/**
 * Get matching scoring assets for a given score and criteria
 * GET /api/scoring/match?score=85&activityType=reading&userLevel=beginner
 */
router.get('/match', (req, res) => {
  try {
    const { score, activityType, userLevel, language = 'zh-CN' } = req.query
    
    if (!score) {
      return res.status(400).json({ success: false, message: 'Score is required' })
    }
    
    const targetScore = Number(score)
    
    // First check for matching patterns
    let matchingPatterns = scoringPatterns.filter(pattern => {
      if (!pattern.isActive) return false
      
      const criteria = pattern.criteria
      let matches = true
      
      if (criteria.minScore !== undefined && targetScore < criteria.minScore) matches = false
      if (criteria.maxScore !== undefined && targetScore > criteria.maxScore) matches = false
      if (criteria.activityType && activityType && criteria.activityType !== activityType) matches = false
      if (criteria.userLevel && userLevel && criteria.userLevel !== userLevel) matches = false
      
      return matches
    })
    
    // Get all assets from matching patterns
    const patternAssetIds = matchingPatterns.flatMap(pattern => pattern.assetIds)
    const patternAssets = scoringAssets.filter(asset => 
      patternAssetIds.includes(asset.id) && asset.isActive && asset.language === language
    )
    
    // If no pattern assets found, get direct matching assets
    let finalAssets = patternAssets
    if (finalAssets.length === 0) {
      finalAssets = scoringAssets.filter(asset => 
        asset.isActive &&
        asset.language === language &&
        (!asset.triggerScore || asset.triggerScore <= targetScore) &&
        (!asset.maxScore || asset.maxScore >= targetScore)
      )
    }
    
    // Filter by user level if provided
    if (userLevel) {
      finalAssets = finalAssets.filter(asset => 
        !asset.level || asset.level === userLevel
      )
    }
    
    // Sort by relevance (score difference)
    finalAssets.sort((a, b) => {
      const aDiff = a.triggerScore ? Math.abs(a.triggerScore - targetScore) : 100
      const bDiff = b.triggerScore ? Math.abs(b.triggerScore - targetScore) : 100
      return aDiff - bDiff
    })
    
    res.json({ 
      success: true, 
      data: finalAssets 
    })
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: String(error) })
  }
})

/**
 * Get scoring statistics
 * GET /api/scoring/stats
 */
router.get('/stats', (req, res) => {
  try {
    const stats = {
      totalAssets: scoringAssets.length,
      activeAssets: scoringAssets.filter(asset => asset.isActive).length,
      byType: scoringAssets.reduce((acc, asset) => {
        acc[asset.type] = (acc[asset.type] || 0) + 1
        return acc
      }, {} as Record<string, number>),
      byCategory: scoringAssets.reduce((acc, asset) => {
        acc[asset.category] = (acc[asset.category] || 0) + 1
        return acc
      }, {} as Record<string, number>),
      totalPatterns: scoringPatterns.length,
      activePatterns: scoringPatterns.filter(pattern => pattern.isActive).length,
      byPatternType: scoringPatterns.reduce((acc, pattern) => {
        acc[pattern.patternType] = (acc[pattern.patternType] || 0) + 1
        return acc
      }, {} as Record<string, number>)
    }
    
    res.json({ success: true, data: stats })
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: String(error) })
  }
})

export default router
