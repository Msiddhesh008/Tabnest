import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { seedIfNeeded } from '@/utils/seed'
import App from './App'
import './index.css'

seedIfNeeded()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
