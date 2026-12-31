import React from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import { AppScopeProvider } from './context/AppScopeContext'
import { PgReadinessProvider } from './context/PgReadinessContext'
import { AnalyticsConsentProvider } from './context/AnalyticsConsentContext'
import './index.css'
// import './mock.js' // Disabled to use actual backend integration

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <AnalyticsConsentProvider>
        <AppScopeProvider>
          <PgReadinessProvider>
            <App />
          </PgReadinessProvider>
        </AppScopeProvider>
      </AnalyticsConsentProvider>
    </BrowserRouter>
  </React.StrictMode>
)
