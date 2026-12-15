import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import AvisoArmazenamento from './components/AvisoArmazenamento'
import { PreferenciasProvider } from './contexto/PreferenciasContexto'
import LimiteErro from './components/LimiteErro'
import './styles/global.css'

// Ponto de entrada da aplicação.
// BrowserRouter habilita a navegação entre páginas sem recarregar o site.
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <LimiteErro>
      <BrowserRouter>
        <PreferenciasProvider>
          <App />
          <AvisoArmazenamento />
        </PreferenciasProvider>
      </BrowserRouter>
    </LimiteErro>
  </StrictMode>
)
