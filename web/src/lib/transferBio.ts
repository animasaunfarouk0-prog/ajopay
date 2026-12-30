import { startAuthentication, startRegistration } from '@simplewebauthn/browser'
import { api, getSession } from './api'

const flag = () => `ajopay_transfer_bio_${getSession()?.user.id}`
export const hasTransferBio = () => localStorage.getItem(flag()) === '1'

export async function enableTransferBio(pin: string) {
  const optionsJSON = await api<Parameters<typeof startRegistration>[0]['optionsJSON']>('/auth/bio/register-options', { pin })
  const response = await startRegistration({ optionsJSON })
  await api('/auth/bio/register', { response })
  localStorage.setItem(flag(), '1')
}

export async function approveWithFingerprint() {
  // {} makes the api helper send a POST
  const optionsJSON = await api<Parameters<typeof startAuthentication>[0]['optionsJSON']>('/auth/bio/auth-options', {})
  const response = await startAuthentication({ optionsJSON })
  const { token } = await api<{ token: string }>('/auth/bio/auth-verify', { response })
  return token
}