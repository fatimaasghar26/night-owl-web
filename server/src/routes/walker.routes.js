// walker.routes.js — /api/walker/... (walkers only: users with role "user")
//
//   GET    /contacts                          my trusted circle
//   POST   /contacts                          add someone
//   PATCH  /contacts/:id                      edit someone
//   DELETE /contacts/:id                      remove someone
//   GET    /walk                              my walk: nothing / looking (+ ranked partners) / walking
//   POST   /walk                              post a walk request
//   POST   /walk/proposals                    { requestId } send someone a walk request
//   POST   /walk/proposals/:id/accept         accept a request someone sent me
//   POST   /walk/proposals/:id/decline        decline it
//   POST   /walk/proposals/:id/withdraw       take back a request I sent
//   POST   /walk/location                     share my current location
//   POST   /walk/sos                          SOS: alert my trusted circle
//   POST   /walk/arrived                      "I've arrived safely"
//   POST   /walk/cancel                       cancel a posted walk / end a walk
import { Router } from 'express'
import { requireAuth, requireRole } from '../middleware/auth.js'
import * as walker from '../controllers/walker.controller.js'

const router = Router()
router.use(requireAuth, requireRole('user'))

router.get('/contacts', walker.listContacts)
router.post('/contacts', walker.addContact)
router.patch('/contacts/:id', walker.updateContact)
router.delete('/contacts/:id', walker.removeContact)

router.get('/walk', walker.getWalk)
router.post('/walk', walker.planWalk)
router.post('/walk/proposals', walker.proposeWalk)
router.post('/walk/proposals/:id/accept', walker.acceptProposal)
router.post('/walk/proposals/:id/decline', walker.declineProposal)
router.post('/walk/proposals/:id/withdraw', walker.withdrawProposal)
router.post('/walk/location', walker.updateLocation)
router.post('/walk/sos', walker.pressSos)
router.post('/walk/arrived', walker.arrived)
router.post('/walk/cancel', walker.cancelWalk)

export default router
