import { useState, useEffect } from 'react'

function ordinal(n) {
  const s = ['th', 'st', 'nd', 'rd']
  const v = n % 100
  return n + (s[(v - 20) % 10] || s[v] || s[0])
}

export default function useClock() {
  const [time, setTime] = useState('')

  useEffect(() => {
    const tick = () => {
      const now = new Date()
      const hm = now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true })
      const day = now.toLocaleDateString('en-US', { weekday: 'long' })
      const month = now.toLocaleDateString('en-US', { month: 'long' })
      const year = now.getFullYear()
      setTime(`${hm}, ${day}, ${month} ${ordinal(now.getDate())}, ${year}`)
    }
    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [])

  return time
}
