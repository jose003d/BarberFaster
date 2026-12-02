import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@flaticon/flaticon-uicons/css/bold/rounded.css'
import './styles/index.css'
import App from './App.jsx'
import ErrorBoundary from './shared/components/ErrorBoundary.jsx'
import './styles/buttons.css'

// Monta la aplicación React con estilos globales y una frontera para errores de render.
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>,
)
