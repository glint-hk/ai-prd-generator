import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import SharedView from './components/SharedView.jsx'
import { isShareHash, readHash } from './lib/share.js'
import './index.css'

const root = ReactDOM.createRoot(document.getElementById('root'))

async function show() {
  const opened = isShareHash(location.hash) ? await readHash(location.hash) : null
  // Comments are saved with the PRD, so their link has done its job. A shared PRD stays in the address.
  if (opened && opened.kind !== 'prd') history.replaceState(null, '', location.pathname)
  root.render(<React.StrictMode>{opened?.kind === 'prd' ? <SharedView doc={opened.doc} /> : <App incoming={opened} />}</React.StrictMode>)
}

// A link pasted over an open page only changes the part after "#", which doesn't reload by itself
window.addEventListener('hashchange', () => isShareHash(location.hash) && location.reload())
show()
