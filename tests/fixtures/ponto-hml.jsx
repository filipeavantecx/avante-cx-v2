import React from 'react'
import {createRoot} from 'react-dom/client'
import {AuthProvider} from '../../src/context/AuthContext'
import PontoAvanteLegadoPage from '../../src/pages/PontoAvanteLegadoPage'
import '../../src/styles.css'
createRoot(document.getElementById('root')).render(<AuthProvider><PontoAvanteLegadoPage/></AuthProvider>)
