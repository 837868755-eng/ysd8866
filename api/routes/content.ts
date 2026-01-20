/**
 * Content Management API Routes
 * Handle FAQ, customer service, business content
 */
import { Router, type Request, type Response } from 'express'
import { z } from 'zod'

const router = Router()

// Schemas for validation
const faqSchema = z.object({
  question: z.string().min(5).max(200),
  answer: z.string().min(10).max(2000),
  category: z.enum(['general', 'technical', 'payment', 'learning']),
  isActive: z.boolean().default(true),
})

const faqUpdateSchema = faqSchema.partial()

const serviceSchema = z.object({
  title: z.string().min(2).max(100),
  content: z.string().min(10).max(2000),
  type: z.enum(['wechat', 'email', 'phone']),
  contact: z.string().min(5).max(100),
  isActive: z.boolean().default(true),
})

const serviceUpdateSchema = serviceSchema.partial()

const businessSchema = z.object({
  title: z.string().min(2).max(100),
  content: z.string().min(10).max(2000),
  email: z.string().email(),
  isActive: z.boolean().default(true),
})

const businessUpdateSchema = businessSchema.partial()

// Mock data
let faqs: Array<{
  id: string
  question: string
  answer: string
  category: string
  isActive: boolean
  createdAt: string
  updatedAt: string
}> = [
  {
    id: '1',
    question: '如何注册账号？',
    answer: '点击首页的"立即注册"按钮，输入手机号和验证码即可完成注册。',
    category: 'general',
    isActive: true,
    createdAt: '2024-01-01',
    updatedAt: '2024-01-01'
  },
  {
    id: '2',
    question: '如何解锁VIP课程？',
    answer: '您可以通过积分兑换、激活码或支付来解锁VIP课程。',
    category: 'payment',
    isActive: true,
    createdAt: '2024-01-01',
    updatedAt: '2024-01-01'
  }
]

let serviceContacts: Array<{
  id: string
  title: string
  content: string
  type: string
  contact: string
  isActive: boolean
  createdAt: string
  updatedAt: string
}> = [
  {
    id: '1',
    title: '微信客服',
    content: '添加我们的企业微信，获得一对一的学习指导。',
    type: 'wechat' as const,
    contact: 'study_assistant_2024',
    isActive: true,
    createdAt: '2024-01-01',
    updatedAt: '2024-01-01'
  },
  {
    id: '2',
    title: '邮箱支持',
    content: '发送邮件到我们的支持邮箱，我们会在24小时内回复。',
    type: 'email' as const,
    contact: 'support@englishspeed.com',
    isActive: true,
    createdAt: '2024-01-01',
    updatedAt: '2024-01-01'
  }
]

let businessInfo: Array<{
  id: string
  title: string
  content: string
  email: string
  isActive: boolean
  createdAt: string
  updatedAt: string
}> = [
  {
    id: '1',
    title: '商务合作',
    content: '欢迎教育机构、学校等合作伙伴与我们联系，共同推进英语教育事业。',
    email: 'business@englishspeed.com',
    isActive: true,
    createdAt: '2024-01-01',
    updatedAt: '2024-01-01'
  }
]

/**
 * Get FAQ list
 * GET /api/content/faqs
 */
router.get('/faqs', async (req: Request, res: Response): Promise<void> => {
  try {
    const { page = 1, limit = 10, category, search } = req.query
    const pageNum = Number(page)
    const limitNum = Number(limit)
    
    let filteredFaqs = faqs.filter(faq => faq.isActive)
    
    if (category) {
      filteredFaqs = filteredFaqs.filter(faq => faq.category === category)
    }
    
    if (search) {
      const searchTerm = String(search).toLowerCase()
      filteredFaqs = filteredFaqs.filter(faq => 
        faq.question.toLowerCase().includes(searchTerm) ||
        faq.answer.toLowerCase().includes(searchTerm)
      )
    }
    
    const startIndex = (pageNum - 1) * limitNum
    const endIndex = startIndex + limitNum
    const paginatedFaqs = filteredFaqs.slice(startIndex, endIndex)
    
    res.json({
      success: true,
      data: {
        faqs: paginatedFaqs,
        pagination: {
          page: pageNum,
          limit: limitNum,
          total: filteredFaqs.length,
          pages: Math.ceil(filteredFaqs.length / limitNum)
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
 * Create FAQ
 * POST /api/content/faqs
 */
router.post('/faqs', async (req: Request, res: Response): Promise<void> => {
  try {
    const validation = faqSchema.safeParse(req.body)
    
    if (!validation.success) {
      res.status(400).json({
        success: false,
        message: 'Validation error',
        errors: validation.error.errors
      })
      return
    }

    const newFaq = {
      id: String(faqs.length + 1),
      question: validation.data.question,
      answer: validation.data.answer,
      category: validation.data.category,
      isActive: validation.data.isActive ?? true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }

    faqs.push(newFaq)

    res.status(201).json({
      success: true,
      message: 'FAQ created successfully',
      data: newFaq
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error'
    })
  }
})

/**
 * Update FAQ
 * PUT /api/content/faqs/:id
 */
router.put('/faqs/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params
    const validation = faqSchema.partial().safeParse(req.body)
    
    if (!validation.success) {
      res.status(400).json({
        success: false,
        message: 'Validation error',
        errors: validation.error.errors
      })
      return
    }

    const faqIndex = faqs.findIndex(f => f.id === id)
    if (faqIndex === -1) {
      res.status(404).json({
        success: false,
        message: 'FAQ not found'
      })
      return
    }

    faqs[faqIndex] = {
      ...faqs[faqIndex],
      ...validation.data,
      updatedAt: new Date().toISOString()
    }

    res.json({
      success: true,
      message: 'FAQ updated successfully',
      data: faqs[faqIndex]
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error'
    })
  }
})

/**
 * Delete FAQ
 * DELETE /api/content/faqs/:id
 */
router.delete('/faqs/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params
    const faqIndex = faqs.findIndex(f => f.id === id)
    
    if (faqIndex === -1) {
      res.status(404).json({
        success: false,
        message: 'FAQ not found'
      })
      return
    }

    faqs.splice(faqIndex, 1)
    
    res.json({
      success: true,
      message: 'FAQ deleted successfully'
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error'
    })
  }
})

/**
 * Get service contacts
 * GET /api/content/services
 */
router.get('/services', async (req: Request, res: Response): Promise<void> => {
  try {
    const { type } = req.query
    let filteredServices = serviceContacts.filter(service => service.isActive)
    
    if (type) {
      filteredServices = filteredServices.filter(service => service.type === type)
    }
    
    res.json({
      success: true,
      data: {
        services: filteredServices,
        total: filteredServices.length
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
 * Create service contact
 * POST /api/content/services
 */
router.post('/services', async (req: Request, res: Response): Promise<void> => {
  try {
    const validation = serviceSchema.safeParse(req.body)
    
    if (!validation.success) {
      res.status(400).json({
        success: false,
        message: 'Validation error',
        errors: validation.error.errors
      })
      return
    }

    const newService = {
      id: String(serviceContacts.length + 1),
      title: validation.data.title,
      content: validation.data.content,
      type: validation.data.type,
      contact: validation.data.contact,
      isActive: validation.data.isActive ?? true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }

    serviceContacts.push(newService)

    res.status(201).json({
      success: true,
      message: 'Service contact created successfully',
      data: newService
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error'
    })
  }
})

/**
 * Update service contact
 * PUT /api/content/services/:id
 */
router.put('/services/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params
    const validation = serviceSchema.partial().safeParse(req.body)
    
    if (!validation.success) {
      res.status(400).json({
        success: false,
        message: 'Validation error',
        errors: validation.error.errors
      })
      return
    }

    const serviceIndex = serviceContacts.findIndex(s => s.id === id)
    if (serviceIndex === -1) {
      res.status(404).json({
        success: false,
        message: 'Service contact not found'
      })
      return
    }

    serviceContacts[serviceIndex] = {
      id: serviceContacts[serviceIndex].id,
      title: validation.data.title ?? serviceContacts[serviceIndex].title,
      content: validation.data.content ?? serviceContacts[serviceIndex].content,
      type: validation.data.type ?? serviceContacts[serviceIndex].type,
      contact: validation.data.contact ?? serviceContacts[serviceIndex].contact,
      isActive: validation.data.isActive ?? serviceContacts[serviceIndex].isActive,
      createdAt: serviceContacts[serviceIndex].createdAt,
      updatedAt: new Date().toISOString()
    }

    res.json({
      success: true,
      message: 'Service contact updated successfully',
      data: serviceContacts[serviceIndex]
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error'
    })
  }
})

/**
 * Get business information
 * GET /api/content/business
 */
router.get('/business', async (req: Request, res: Response): Promise<void> => {
  try {
    const activeBusinessInfo = businessInfo.filter(b => b.isActive)
    
    res.json({
      success: true,
      data: {
        businessInfo: activeBusinessInfo,
        total: activeBusinessInfo.length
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
 * Create business information
 * POST /api/content/business
 */
router.post('/business', async (req: Request, res: Response): Promise<void> => {
  try {
    const validation = businessSchema.safeParse(req.body)
    
    if (!validation.success) {
      res.status(400).json({
        success: false,
        message: 'Validation error',
        errors: validation.error.errors
      })
      return
    }

    const newBusiness = {
      id: String(businessInfo.length + 1),
      title: validation.data.title,
      content: validation.data.content,
      email: validation.data.email,
      isActive: validation.data.isActive ?? true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }

    businessInfo.push(newBusiness)

    res.status(201).json({
      success: true,
      message: 'Business information created successfully',
      data: newBusiness
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error'
    })
  }
})

/**
 * Submit feedback/contact form
 * POST /api/content/feedback
 */
router.post('/feedback', async (req: Request, res: Response): Promise<void> => {
  try {
    const feedbackSchema = z.object({
      name: z.string().min(2).max(50),
      email: z.string().email(),
      subject: z.string().min(5).max(100),
      message: z.string().min(10).max(1000),
      type: z.enum(['general', 'technical', 'business', 'feedback']).default('general')
    })
    
    const validation = feedbackSchema.safeParse(req.body)
    
    if (!validation.success) {
      res.status(400).json({
        success: false,
        message: 'Validation error',
        errors: validation.error.errors
      })
      return
    }

    // Mock: Store feedback (in real app, send email or store in database)
    const feedback = {
      id: String(Date.now()),
      ...validation.data,
      createdAt: new Date().toISOString(),
      status: 'pending'
    }

    res.json({
      success: true,
      message: 'Feedback submitted successfully',
      data: feedback
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error'
    })
  }
})

export default router