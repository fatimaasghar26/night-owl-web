// AuthContext.js — a React Context that holds "who is logged in".
// Any component can read it with the useAuth() hook (src/hooks/useAuth.js),
// instead of passing the user down through props on every page.
import { createContext } from 'react'

export const AuthContext = createContext(null)
