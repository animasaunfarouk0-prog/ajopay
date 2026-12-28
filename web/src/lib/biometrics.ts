const toBase64 = (buf: ArrayBuffer) =>
  btoa(String.fromCharCode(...new Uint8Array(buf)))

const fromBase64 = (str: string) =>
  Uint8Array.from(atob(str), (c) => c.charCodeAt(0))

export async function isBiometricSupported(): Promise<boolean> {
  if (!window.PublicKeyCredential || !navigator.credentials) return false
  try {
    return await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()
  } catch {
    return false
  }
}

export function hasBiometricEnabled(userId: string): boolean {
  return Boolean(localStorage.getItem(`ajopay_bio_${userId}`))
}

export async function registerBiometric(user: { id: string; email: string; name: string }): Promise<boolean> {
  const challenge = crypto.getRandomValues(new Uint8Array(32))
  const userIdBytes = new TextEncoder().encode(user.id)

  const cred = (await navigator.credentials.create({
    publicKey: {
      challenge,
      rp: { name: 'Ajopay', id: window.location.hostname },
      user: {
        id: userIdBytes,
        name: user.email,
        displayName: user.name,
      },
      pubKeyCredParams: [
        { type: 'public-key', alg: -7 },   // ES256
        { type: 'public-key', alg: -257 }, // RS256
      ],
      authenticatorSelection: {
        authenticatorAttachment: 'platform',
        userVerification: 'required',
      },
      timeout: 60_000,
    },
  })) as PublicKeyCredential | null

  if (!cred) return false
  localStorage.setItem(`ajopay_bio_${user.id}`, toBase64(cred.rawId))
  return true
}

export async function verifyBiometric(userId: string): Promise<boolean> {
  const savedId = localStorage.getItem(`ajopay_bio_${userId}`)
  if (!savedId) return false

  const challenge = crypto.getRandomValues(new Uint8Array(32))
  const assertion = await navigator.credentials.get({
    publicKey: {
      challenge,
      rpId: window.location.hostname,
      allowCredentials: [
        {
          type: 'public-key',
          id: fromBase64(savedId),
          transports: ['internal'],
        },
      ],
      userVerification: 'required',
      timeout: 60_000,
    },
  })

  return Boolean(assertion)
}

export function disableBiometric(userId: string) {
  localStorage.removeItem(`ajopay_bio_${userId}`)
}
