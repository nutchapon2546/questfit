import { useEffect, useState } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { api, type AuthUser } from './lib/api'
import type { Profile } from './lib/types'
import Layout from './components/Layout'
import { Spinner } from './components/ui'
import Login from './pages/Login'
import Onboarding from './pages/Onboarding'
import Home from './pages/Home'
import Play from './pages/Play'
import Game from './pages/Game'
import Checkin from './pages/Checkin'
import Weight from './pages/Weight'
import ProgressPage from './pages/Progress'
import Survey from './pages/Survey'
import Me from './pages/Me'
import Town from './pages/Town'
import Spin from './pages/Spin'
import Attack from './pages/Attack'
import Friends from './pages/Friends'

export default function App() {
  const [user, setUser] = useState<AuthUser | null | undefined>(undefined)
  const [profile, setProfile] = useState<Profile | null | undefined>(undefined)

  useEffect(() => {
    api.getUser().then(setUser)
    return api.onAuth(setUser)
  }, [])
  useEffect(() => {
    if (user) api.getProfile().then(setProfile).catch(() => setProfile(null))
    else if (user === null) setProfile(null)
  }, [user])

  if (user === undefined || (user && profile === undefined)) return <Spinner />
  if (!user) return <Login />
  if (!profile?.onboarded) return <Onboarding onDone={() => api.getProfile().then(setProfile)} />

  return (
    <Routes>
      <Route path="town" element={<Town />} />
      <Route path="town/spin" element={<Spin />} />
      <Route path="town/attack" element={<Attack />} />
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="play" element={<Play />} />
        <Route path="play/:gameId" element={<Game />} />
        <Route path="checkin" element={<Checkin />} />
        <Route path="weight" element={<Weight />} />
        <Route path="progress" element={<ProgressPage />} />
        <Route path="survey/:kind/:phase" element={<Survey />} />
        <Route path="me" element={<Me />} />
        <Route path="friends" element={<Friends />} />
        <Route path="*" element={<Navigate to="/" />} />
      </Route>
    </Routes>
  )
}
