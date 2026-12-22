// app.js — builds the Express application (routes + middleware).
// Kept separate from server.js so the app can be imported by tests without starting a server.
import express from 'express'
import cors from 'cors'
import healthRoutes from './routes/health.routes.js'
import authRoutes from './routes/auth.routes.js'
import guardianRoutes from './routes/guardian.routes.js'
import adminRoutes from './routes/admin.routes.js'
import feedbackRoutes from './routes/feedback.routes.js'
import demoRoutes from './routes/demo.routes.js'
import configRoutes from './routes/config.routes.js'
import statsRoutes from './routes/stats.routes.js'
import walkerRoutes from './routes/walker.routes.js'
import chatRoutes from './routes/chat.routes.js'
import { notFound, errorHandler } from './middleware/errorHandlers.js'

const app = express()

// On Render/Vercel the API sits behind a proxy; this makes req.ip the real
// visitor's address (needed for the login rate limit)
app.set('trust proxy', 1)
app.disable('x-powered-by') // don't advertise that we use Express

// ---------- Middleware: runs for every request, top to bottom ----------

// CORS: only our own website may call this API from a browser.
// CLIENT_URL can list several sites separated by commas (local dev + Vercel).
const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((url) => url.trim())
app.use(cors({ origin: allowedOrigins }))

// Read JSON request bodies (e.g. login forms) into req.body — max 100 kB
app.use(express.json({ limit: '100kb' }))
// Express 5 leaves req.body undefined when there is no body; use {} so routes can read it safely
app.use((req, res, next) => {
  req.body ??= {}
  next()
})

// ---------- Routes ----------
app.use('/api/health', healthRoutes)
app.use('/api/config', configRoutes) // public: which features are on (demo, phone login)
app.use('/api/stats', statsRoutes) // public: real totals for the home page
app.use('/api/auth', authRoutes) // login, register, my profile
app.use('/api/walker', walkerRoutes) // walkers only
app.use('/api/chat', chatRoutes) // walkers only: chat with my walking partner
app.use('/api/guardian', guardianRoutes) // guardians only
app.use('/api/admin', adminRoutes) // admins only
app.use('/api/feedback', feedbackRoutes) // public Contact form
app.use('/api/demo', demoRoutes) // demo mode only: reset + simulated walking

// ---------- Errors (must be last) ----------
app.use(notFound)
app.use(errorHandler)

export default app
