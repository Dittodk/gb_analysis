import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import '@fontsource/laila/600.css'
import '@fontsource-variable/anek-latin'
import './styles.css'
import App from './App.jsx'

// Charts are drawn on canvas, so the fonts must be ready first. Never wait more than a second for them.
const fonts = ['600 20px Laila', '400 14px "Anek Latin Variable"', '600 14px "Anek Latin Variable"'].map((x) => document.fonts.load(x, 'A1₹'))
Promise.race([Promise.allSettled(fonts), new Promise((r) => setTimeout(r, 1000))]).then(() =>
  createRoot(document.getElementById('root')).render(<BrowserRouter><App /></BrowserRouter>))
