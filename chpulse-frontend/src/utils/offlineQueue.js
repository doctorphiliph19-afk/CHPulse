const QUEUE_KEY = 'chpulse_offline_referrals'

export function getOfflineQueue() {
  const stored = window.sessionStorage.getItem(QUEUE_KEY)
  if (!stored) return []

  const queue = JSON.parse(stored)
  if (!Array.isArray(queue)) {
    throw new Error('The offline referral queue is invalid. Clear this tab’s session storage before continuing.')
  }
  return queue
}

function saveQueue(queue) {
  window.sessionStorage.setItem(QUEUE_KEY, JSON.stringify(queue))
}

function queueReferral(payload, allowOffline) {
  if (!allowOffline) {
    throw new Error('Referral was not sent. Enable the temporary offline queue to save it in this tab.')
  }
  const queue = getOfflineQueue()
  if (!queue.some((item) => item.idempotencyKey === payload.idempotencyKey)) {
    queue.push({ ...payload, queuedAt: new Date().toISOString() })
    saveQueue(queue)
  }
}

async function postReferral(payload, token) {
  const response = await fetch(`${import.meta.env.VITE_API_URL || '/api'}/referrals`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  })
  const result = await response.json()
  if (!response.ok) throw new Error(result.message || 'The referral could not be created.')
  return result
}

export async function submitReferralWithOfflineSupport(payload, { token, allowOffline }) {
  if (!token) throw new Error('Sign in before creating a referral.')
  if (!navigator.onLine) {
    queueReferral(payload, allowOffline)
    return { offline: true }
  }

  try {
    const result = await postReferral(payload, token)
    return { offline: false, data: result }
  } catch (error) {
    if (error instanceof TypeError) {
      queueReferral(payload, allowOffline)
      return { offline: true }
    }
    throw error
  }
}

export async function syncOfflineReferrals(token) {
  if (!navigator.onLine || !token) return { synced: 0, remaining: getOfflineQueue().length }

  const queue = getOfflineQueue()
  const remaining = []
  const failures = []
  let synced = 0

  for (const item of queue) {
    try {
      await postReferral(item, token)
      synced += 1
    } catch (error) {
      remaining.push(item)
      failures.push(error.message || 'An offline referral could not be synced.')
      if (error instanceof TypeError && !navigator.onLine) {
        remaining.push(...queue.slice(queue.indexOf(item) + 1))
        break
      }
    }
  }

  saveQueue(remaining)
  return { synced, remaining: remaining.length, failures }
}
