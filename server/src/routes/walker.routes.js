// walker.routes.js — /api/walker/... (walkers only: users with role "user")
//
//   GET    /contacts            my trusted circle
//   POST   /contacts            add someone
//   DELETE /contacts/:id        remove someone
//   GET    /walk                my current walk (waiting / walking / nothing)
//   POST   /walk                plan a walk → the server looks for a partner
//   POST   /walk/location       share my current location
//   POST   /walk/sos            SOS: alert my trusted circle
//   POST   /walk/arrived        "I've arrived safely"
//   POST   /walk/cancel         cancel a planned walk / end a walk
import { Router } from 'express'
import { requireAuth, requireRole } from '../middleware/auth.js'
import * as walker from '../controllers/walker.controller.js'

const router = Router()
router.use(requireAuth, requireRole('user'))

router.get('/contacts', walker.listContacts)
router.post('/contacts', walker.addContact)
router.delete('/contacts/:id', walker.removeContact)

router.get('/walk', walker.getWalk)
router.post('/walk', walker.planWalk)
router.post('/walk/location', walker.updateLocation)
router.post('/walk/sos', walker.pressSos)
router.post('/walk/arrived', walker.arrived)
router.post('/walk/cancel', walker.cancelWalk)

export default router
