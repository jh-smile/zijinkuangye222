import { Router } from 'express'

const router = Router()
const startTime = Date.now()

// 健康检查接口
router.get('/', (req, res) => {
  res.json({
    code: 0,
    status: 'ok',
    service: 'zijinkuangye-backend',
    uptime: Math.floor((Date.now() - startTime) / 1000),
    timestamp: new Date().toISOString()
  })
})

export default router
