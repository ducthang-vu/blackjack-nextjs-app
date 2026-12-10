import React, { useEffect } from 'react'
import '../styles/globals.css'
import type { AppProps /*, AppContext */ } from 'next/app'
import store from '../store/store'
import { persistStore } from '../store/persistStore'
import { Provider } from 'react-redux'

function MyApp({ Component, pageProps }: AppProps) {
  // In the browser only: resume the saved game, then keep it saved.
  useEffect(() => persistStore(store), [])

  return (
    <Provider store={store}>
      <React.StrictMode>
        <Component {...pageProps} />
      </React.StrictMode>
    </Provider>
  )
}

export default MyApp
