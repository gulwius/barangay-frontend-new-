import { useState, useEffect, useRef } from 'react'
import api from '../api/axios'

function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4)
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/')
  const rawData = window.atob(base64)
  const output = new Uint8Array(rawData.length)
  for (let i = 0; i < rawData.length; i++) {
    output[i] = rawData.charCodeAt(i)
  }
  return output
}

export function usePushNotifications() {
  const [permission, setPermission] = useState(
    typeof Notification !== 'undefined' ? Notification.permission : 'default'
  )
  const subscribedRef = useRef(false)

  const supported =
    typeof window !== 'undefined' &&
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window

  // If already granted on mount, subscribe silently (once only)
  useEffect(() => {
    if (supported && permission === 'granted' && !subscribedRef.current) {
      subscribedRef.current = true
      subscribeUser()
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  async function subscribeUser() {
    try {
      const reg = await navigator.serviceWorker.ready
      const existing = await reg.pushManager.getSubscription()
      if (existing) {
        await sendToServer(existing)
        return
      }
      const { data } = await api.get('/push/vapid-key/')
      const appKey = urlBase64ToUint8Array(data.public_key)
      const subscription = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: appKey,
      })
      await sendToServer(subscription)
    } catch (err) {
      console.error('Push subscription error:', err)
    }
  }

  async function sendToServer(subscription) {
    const sub = subscription.toJSON()
    await api.post('/push/subscribe/', {
      endpoint: sub.endpoint,
      keys: sub.keys,
    })
  }

  async function requestPermission() {
    if (!supported) return 'unsupported'
    const result = await Notification.requestPermission()
    setPermission(result)
    if (result === 'granted') {
      await subscribeUser()
    }
    return result
  }

  return { permission, supported, requestPermission }
}
