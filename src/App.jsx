import React from 'react'
import TimeTracker from './components/TimeTracker'
import './styles/App.css'

function App() {
  return (
    <div className="app">
      <header className="app-header">
        <h1>מעקב שעות עבודה</h1>
      </header>
      <main className="app-main">
        <TimeTracker />
      </main>
    </div>
  )
}

export default App
