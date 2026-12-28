import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import Splash from './components/Splash'
import App from './App.tsx'
import Popups from './components/Popups.tsx'
import ErrorBoundary from './components/ErrorBoundary'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
      <Popups />
      <Splash/>
    </ErrorBoundary>
  </StrictMode>,
)

