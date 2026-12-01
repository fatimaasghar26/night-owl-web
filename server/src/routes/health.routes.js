// health.routes.js — GET /api/health
// A tiny "is the server alive?" endpoint. Hosting services (like Render) call it
// to check the API is up, and we use it to confirm the database is connected.
import { Router } from 'express'
import { databaseStatus } from '../config/db.js'

const router = Router()

router.get('/', (req, res) => {
  res.json({
    status: 'ok',
    database: databaseStatus(), // "connected" once Atlas is set up
    time: new Date().toISOString(),
  })
})

export default router
