/**
 * API Integrations Management (API集成管理)
 * Microsoft Speech API, WeChat Login, Payment Management
 */
import { Router, type Request, type Response } from 'express'
import { z } from 'zod'

const router = Router()

// --- Enhanced Schemas ---

// Microsoft Speech API Configuration Schema
const speechApiConfigSchema = z.object({
  name: z.string().min(2).max(100),
  apiKey: z.string().min(10),
  region: z.string().min(2),
  voiceName: z.string().min(2),
  isActive: z.boolean().default(true),
  priority: z.number().int().default(1),
  description: z.string().max(500).optional(),
})

const updateSpeechApiConfigSchema = speechApiConfigSchema.partial()

// WeChat Login Configuration Schema
const wechatLoginConfigSchema = z.object({
  appId: z.string().min(10),
  appSecret: z.string().min(10),
  redirectUri: z.string().url(),
  scope: z.string().default('snsapi_userinfo'),
  isActive: z.boolean().default(true),
  description: z.string().max(500).optional(),
})

const updateWechatLoginConfigSchema = wechatLoginConfigSchema.partial()

// Payment Configuration Schema
const paymentConfigSchema = z.object({
  type: z.enum(['wechat', 'alipay']),
  appId: z.string().min(10),
  merchantId: z.string().min(10),
  apiKey: z.string().min(10),
  isSandbox: z.boolean().default(false),
  isActive: z.boolean().default(true),
  description: z.string().max(500).optional(),
})

const updatePaymentConfigSchema = paymentConfigSchema.partial()

// --- Enhanced Mock Data ---

// Microsoft Speech API Configurations
let speechApiConfigs: any[] = [
  {
    id: 'speech_1',
    name: 'Default Voice',
    apiKey: 'mock_speech_api_key_123',
    region: 'eastasia',
    voiceName: 'zh-CN-XiaoxiaoNeural',
    isActive: true,
    priority: 1,
    description: 'Default Chinese voice for speech synthesis',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  }
]

// WeChat Login Configurations
let wechatLoginConfigs: any[] = [
  {
    id: 'wechat_1',
    appId: 'mock_wechat_app_id_123',
    appSecret: 'mock_wechat_app_secret_456',
    redirectUri: 'https://example.com/callback/wechat',
    scope: 'snsapi_userinfo',
    isActive: true,
    description: 'Main WeChat login configuration',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  }
]

// Payment Configurations
let paymentConfigs: any[] = [
  {
    id: 'payment_1',
    type: 'wechat',
    appId: 'mock_wechat_pay_app_id_123',
    merchantId: 'mock_merchant_id_456',
    apiKey: 'mock_payment_api_key_789',
    isSandbox: true,
    isActive: true,
    description: 'WeChat payment configuration (sandbox)',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: 'payment_2',
    type: 'alipay',
    appId: 'mock_alipay_app_id_123',
    merchantId: 'mock_alipay_merchant_id_456',
    apiKey: 'mock_alipay_api_key_789',
    isSandbox: true,
    isActive: false,
    description: 'Alipay payment configuration (sandbox)',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  }
]

// --- Microsoft Speech API Routes ---

/**
 * Get all speech API configurations
 * GET /api/integrations/speech
 */
router.get('/speech', (req, res) => {
  try {
    const { isActive, search, sortBy = 'priority', sortOrder = 'asc' } = req.query
    
    let filtered = [...speechApiConfigs]
    
    // Apply filters
    if (isActive !== undefined) {
      filtered = filtered.filter(config => config.isActive === (isActive === 'true'))
    }
    if (search) {
      const searchTerm = String(search).toLowerCase()
      filtered = filtered.filter(config => 
        config.name.toLowerCase().includes(searchTerm) ||
        config.description?.toLowerCase().includes(searchTerm)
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
 * Get speech API configuration by ID
 * GET /api/integrations/speech/:id
 */
router.get('/speech/:id', (req, res) => {
  try {
    const config = speechApiConfigs.find(c => c.id === req.params.id)
    if (!config) {
      return res.status(404).json({ success: false, message: 'Speech API configuration not found' })
    }
    res.json({ success: true, data: config })
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: String(error) })
  }
})

/**
 * Create speech API configuration
 * POST /api/integrations/speech
 */
router.post('/speech', (req, res) => {
  try {
    const validation = speechApiConfigSchema.safeParse(req.body)
    if (!validation.success) {
      return res.status(400).json({ success: false, errors: validation.error.errors })
    }
    
    const newConfig = {
      id: `speech_${Date.now()}`,
      ...validation.data,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }
    
    speechApiConfigs.push(newConfig)
    res.status(201).json({ 
      success: true, 
      message: 'Speech API configuration created successfully',
      data: newConfig 
    })
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: String(error) })
  }
})

/**
 * Update speech API configuration
 * PUT /api/integrations/speech/:id
 */
router.put('/speech/:id', (req, res) => {
  try {
    const validation = updateSpeechApiConfigSchema.safeParse(req.body)
    if (!validation.success) {
      return res.status(400).json({ success: false, errors: validation.error.errors })
    }
    
    const index = speechApiConfigs.findIndex(config => config.id === req.params.id)
    if (index === -1) {
      return res.status(404).json({ success: false, message: 'Speech API configuration not found' })
    }
    
    speechApiConfigs[index] = {
      ...speechApiConfigs[index],
      ...validation.data,
      updatedAt: new Date().toISOString()
    }
    
    res.json({ 
      success: true, 
      message: 'Speech API configuration updated successfully',
      data: speechApiConfigs[index] 
    })
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: String(error) })
  }
})

/**
 * Delete speech API configuration
 * DELETE /api/integrations/speech/:id
 */
router.delete('/speech/:id', (req, res) => {
  try {
    const index = speechApiConfigs.findIndex(config => config.id === req.params.id)
    if (index === -1) {
      return res.status(404).json({ success: false, message: 'Speech API configuration not found' })
    }
    
    const deletedConfig = speechApiConfigs[index]
    speechApiConfigs.splice(index, 1)
    
    res.json({ 
      success: true, 
      message: 'Speech API configuration deleted successfully',
      data: { deletedId: req.params.id, deletedConfig } 
    })
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: String(error) })
  }
})

// --- WeChat Login Routes ---

/**
 * Get all WeChat login configurations
 * GET /api/integrations/wechat/login
 */
router.get('/wechat/login', (req, res) => {
  try {
    const { isActive, search } = req.query
    
    let filtered = [...wechatLoginConfigs]
    
    // Apply filters
    if (isActive !== undefined) {
      filtered = filtered.filter(config => config.isActive === (isActive === 'true'))
    }
    if (search) {
      const searchTerm = String(search).toLowerCase()
      filtered = filtered.filter(config => 
        config.description?.toLowerCase().includes(searchTerm)
      )
    }
    
    res.json({ success: true, data: filtered })
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: String(error) })
  }
})

/**
 * Get WeChat login configuration by ID
 * GET /api/integrations/wechat/login/:id
 */
router.get('/wechat/login/:id', (req, res) => {
  try {
    const config = wechatLoginConfigs.find(c => c.id === req.params.id)
    if (!config) {
      return res.status(404).json({ success: false, message: 'WeChat login configuration not found' })
    }
    res.json({ success: true, data: config })
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: String(error) })
  }
})

/**
 * Create WeChat login configuration
 * POST /api/integrations/wechat/login
 */
router.post('/wechat/login', (req, res) => {
  try {
    const validation = wechatLoginConfigSchema.safeParse(req.body)
    if (!validation.success) {
      return res.status(400).json({ success: false, errors: validation.error.errors })
    }
    
    const newConfig = {
      id: `wechat_login_${Date.now()}`,
      ...validation.data,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }
    
    wechatLoginConfigs.push(newConfig)
    res.status(201).json({ 
      success: true, 
      message: 'WeChat login configuration created successfully',
      data: newConfig 
    })
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: String(error) })
  }
})

/**
 * Update WeChat login configuration
 * PUT /api/integrations/wechat/login/:id
 */
router.put('/wechat/login/:id', (req, res) => {
  try {
    const validation = updateWechatLoginConfigSchema.safeParse(req.body)
    if (!validation.success) {
      return res.status(400).json({ success: false, errors: validation.error.errors })
    }
    
    const index = wechatLoginConfigs.findIndex(config => config.id === req.params.id)
    if (index === -1) {
      return res.status(404).json({ success: false, message: 'WeChat login configuration not found' })
    }
    
    wechatLoginConfigs[index] = {
      ...wechatLoginConfigs[index],
      ...validation.data,
      updatedAt: new Date().toISOString()
    }
    
    res.json({ 
      success: true, 
      message: 'WeChat login configuration updated successfully',
      data: wechatLoginConfigs[index] 
    })
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: String(error) })
  }
})

/**
 * Delete WeChat login configuration
 * DELETE /api/integrations/wechat/login/:id
 */
router.delete('/wechat/login/:id', (req, res) => {
  try {
    const index = wechatLoginConfigs.findIndex(config => config.id === req.params.id)
    if (index === -1) {
      return res.status(404).json({ success: false, message: 'WeChat login configuration not found' })
    }
    
    const deletedConfig = wechatLoginConfigs[index]
    wechatLoginConfigs.splice(index, 1)
    
    res.json({ 
      success: true, 
      message: 'WeChat login configuration deleted successfully',
      data: { deletedId: req.params.id, deletedConfig } 
    })
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: String(error) })
  }
})

// --- Payment Management Routes ---

/**
 * Get all payment configurations
 * GET /api/integrations/payments
 */
router.get('/payments', (req, res) => {
  try {
    const { type, isActive, isSandbox, search } = req.query
    
    let filtered = [...paymentConfigs]
    
    // Apply filters
    if (type) filtered = filtered.filter(config => config.type === type)
    if (isActive !== undefined) {
      filtered = filtered.filter(config => config.isActive === (isActive === 'true'))
    }
    if (isSandbox !== undefined) {
      filtered = filtered.filter(config => config.isSandbox === (isSandbox === 'true'))
    }
    if (search) {
      const searchTerm = String(search).toLowerCase()
      filtered = filtered.filter(config => 
        config.description?.toLowerCase().includes(searchTerm)
      )
    }
    
    res.json({ success: true, data: filtered })
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: String(error) })
  }
})

/**
 * Get payment configuration by ID
 * GET /api/integrations/payments/:id
 */
router.get('/payments/:id', (req, res) => {
  try {
    const config = paymentConfigs.find(c => c.id === req.params.id)
    if (!config) {
      return res.status(404).json({ success: false, message: 'Payment configuration not found' })
    }
    res.json({ success: true, data: config })
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: String(error) })
  }
})

/**
 * Create payment configuration
 * POST /api/integrations/payments
 */
router.post('/payments', (req, res) => {
  try {
    const validation = paymentConfigSchema.safeParse(req.body)
    if (!validation.success) {
      return res.status(400).json({ success: false, errors: validation.error.errors })
    }
    
    const newConfig = {
      id: `payment_${Date.now()}`,
      ...validation.data,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }
    
    paymentConfigs.push(newConfig)
    res.status(201).json({ 
      success: true, 
      message: 'Payment configuration created successfully',
      data: newConfig 
    })
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: String(error) })
  }
})

/**
 * Update payment configuration
 * PUT /api/integrations/payments/:id
 */
router.put('/payments/:id', (req, res) => {
  try {
    const validation = updatePaymentConfigSchema.safeParse(req.body)
    if (!validation.success) {
      return res.status(400).json({ success: false, errors: validation.error.errors })
    }
    
    const index = paymentConfigs.findIndex(config => config.id === req.params.id)
    if (index === -1) {
      return res.status(404).json({ success: false, message: 'Payment configuration not found' })
    }
    
    paymentConfigs[index] = {
      ...paymentConfigs[index],
      ...validation.data,
      updatedAt: new Date().toISOString()
    }
    
    res.json({ 
      success: true, 
      message: 'Payment configuration updated successfully',
      data: paymentConfigs[index] 
    })
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: String(error) })
  }
})

/**
 * Delete payment configuration
 * DELETE /api/integrations/payments/:id
 */
router.delete('/payments/:id', (req, res) => {
  try {
    const index = paymentConfigs.findIndex(config => config.id === req.params.id)
    if (index === -1) {
      return res.status(404).json({ success: false, message: 'Payment configuration not found' })
    }
    
    const deletedConfig = paymentConfigs[index]
    paymentConfigs.splice(index, 1)
    
    res.json({ 
      success: true, 
      message: 'Payment configuration deleted successfully',
      data: { deletedId: req.params.id, deletedConfig } 
    })
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: String(error) })
  }
})

export default router
