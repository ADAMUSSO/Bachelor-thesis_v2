import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom' // <--- TOTO SME PRIDALI
import './index.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>  {/* <--- Obalíme App */}
      <App />
    </BrowserRouter>
  </StrictMode>,
)