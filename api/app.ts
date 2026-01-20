/**
 * This is a API server
 */

import express, {
  type Request,
  type Response,
  type NextFunction,
} from 'express'
import cors from 'cors'
import fs from 'fs'
import path from 'path'
import dotenv from 'dotenv'
import { fileURLToPath } from 'url'
import authRoutes from './routes/auth.js'
import userRoutes from './routes/users.js'
import vipRoutes from './routes/vip.js'
import uploadRoutes from './routes/uploads.js'
import contentRoutes from './routes/content.js'
import worksRoutes from './routes/works.js'
import paymentRoutes from './routes/payment.js'
import earRoutes from './routes/ear.js'
import syncRoutes from './routes/sync.js'
import customRoutes from './routes/custom.js'
import scoringRoutes from './routes/scoring.js'
import integrationRoutes from './routes/integrations.js'
import pageConfigRoutes from './routes/page_config.js'
import pointsRoutes from './routes/points.js'
import membershipRoutes from './routes/membership.js'
import aiEnhancementRoutes from './routes/ai-enhancements.js'

// for esm mode
// const __filename = fileURLToPath(import.meta.url)
// const __dirname = path.dirname(__filename)
const __dirname = process.cwd()

// load env
dotenv.config()

const app: express.Application = express()

app.use(cors())
app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ extended: true, limit: '10mb' }))

/**
 * API Routes
 */
app.use('/api/auth', authRoutes)
app.use('/api/users', userRoutes)
app.use('/api/vip', vipRoutes)
app.use('/api/uploads', uploadRoutes)
app.use('/api/content', contentRoutes)
app.use('/api/works', worksRoutes)
app.use('/api/payment', paymentRoutes)
app.use('/api/ear', earRoutes)
app.use('/api/sync', syncRoutes)
app.use('/api/custom', customRoutes)
app.use('/api/scoring', scoringRoutes)
app.use('/api/integrations', integrationRoutes)
app.use('/api/page-config', pageConfigRoutes)
app.use('/api/points', pointsRoutes)
app.use('/api/membership', membershipRoutes)
app.use('/api/ai', aiEnhancementRoutes)

/**
 * health
 */
app.use(
  '/api/health',
  (req: Request, res: Response, next: NextFunction): void => {
    res.status(200).json({
      success: true,
      message: 'ok',
    })
  },
)

const distDir = path.resolve(__dirname, '../dist')
const distIndex = path.join(distDir, 'index.html')
const hasDist = fs.existsSync(distIndex)

if (hasDist) {
  app.use(express.static(distDir))

  app.get('*', (req: Request, res: Response, next: NextFunction) => {
    if (req.path.startsWith('/api/')) return next()
    res.sendFile(distIndex)
  })
} else {
  app.get('/', (req: Request, res: Response) => {
    res.status(200).json({
      success: true,
      message: 'API server running',
      health: '/api/health',
    })
  })
}

/**
 * error handler middleware
 */
app.use((error: Error, req: Request, res: Response, next: NextFunction) => {
  res.status(500).json({
    success: false,
    error: 'Server internal error',
  })
})

/**
 * 404 handler
 */
app.use((req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    error: 'API not found',
  })
})

export default app
