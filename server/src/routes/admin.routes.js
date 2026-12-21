// admin.routes.js — /api/admin/... (admins only)
//
//   GET    /stats              dashboard KPIs + chart data (MongoDB aggregation)
//   GET    /users              all users
//   POST   /users              add a user
//   PATCH  /users/:uid         edit / verify / block / unblock
//   DELETE /users/:uid         delete a user
//   GET    /contacts           trusted-circle entries (user details modal)
//   GET    /reports            all reports
//   PATCH  /reports/:id        resolve / dismiss / reopen
//   GET    /alerts             SOS log
//   PATCH  /alerts/:id         mark seen
//   GET    /live-tracks        live tracks (SOS log map preview)
//   GET    /feedback           Contact-form messages
import { Router } from 'express'
import { requireAuth, requireRole } from '../middleware/auth.js'
import * as admin from '../controllers/admin.controller.js'

const router = Router()

// Every route in this file: must be logged in AND be an admin
router.use(requireAuth, requireRole('admin'))

router.get('/stats', admin.getStats)

router.get('/users', admin.listUsers)
router.post('/users', admin.createUser)
router.patch('/users/:uid', admin.updateUser)
router.delete('/users/:uid', admin.deleteUser)

router.get('/contacts', admin.listContacts)

router.get('/reports', admin.listReports)
router.patch('/reports/:id', admin.updateReport)

router.get('/alerts', admin.listAlerts)
router.patch('/alerts/:id', admin.updateAlert)
router.get('/live-tracks', admin.listLiveTracks)

router.get('/feedback', admin.listFeedback)

export default router
