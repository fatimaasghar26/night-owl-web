// Entry point: React starts here and draws <App /> inside <div id="root"> in index.html
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

// Library CSS first, so our own CSS (loaded later) can override it
import 'bootstrap/dist/css/bootstrap.min.css'
import './styles/theme.css' // our colours — loaded after Bootstrap so it wins
import './styles/pages.css' // styles for the public pages
import './styles/dashboard.css' // guardian dashboard + admin panel

import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
