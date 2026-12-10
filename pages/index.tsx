import React from 'react'
import Layout from '../layout/Layout'
import SignIn from '../components/SignIn'
import GameScreen from '../components/GameScreen'
import { useAppSelector } from '../store/store'

export default function Home() {
  const { username, ready } = useAppSelector(state => state.user)

  // Until the saved game has been checked (in the browser), show neither
  // screen, so a returning player doesn't see the sign-in flash first.
  return (
    <Layout>
      {!ready ? null : username ?
        <GameScreen username={username}></GameScreen>:
        <SignIn></SignIn>
      }
    </Layout>
  )
}
