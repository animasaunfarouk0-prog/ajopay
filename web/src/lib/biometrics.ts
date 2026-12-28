function bufToBase64Url(buf: ArrayBuffer): string {
  const bytes = new Uint8Array(buf);
  let binary = "";
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function base64UrlToBuf(str: string): ArrayBuffer {
  const base64 = str.replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64.padEnd(
    base64.length + ((4 - (base64.length % 4)) % 4),
    "=",
  );
  const binary = atob(padded);
  const buffer = new ArrayBuffer(binary.length);
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return buffer;
}

export function hasBiometricEnabled(userId: string): boolean {
  return Boolean(localStorage.getItem(`ajopay_bio_${userId}`));
}

export async function registerBiometric(user: {
  id: string;
  email: string;
  name: string;
}): Promise<boolean> {
  if (!window.PublicKeyCredential || !navigator.credentials) {
    throw new Error(
      "Biometrics are not supported in this browser. Open in Chrome or Safari.",
    );
  }

  const challenge = crypto.getRandomValues(new Uint8Array(32));
  const userIdBytes = new TextEncoder().encode(user.id);

  const cred = (await navigator.credentials.create({
    publicKey: {
      challenge,
      rp: { name: "Ajopay", id: window.location.hostname },
      user: {
        id: userIdBytes,
        name: user.email,
        displayName: user.name,
      },
      pubKeyCredParams: [
        { type: "public-key", alg: -7 },
        { type: "public-key", alg: -257 },
      ],
      authenticatorSelection: {
        authenticatorAttachment: "platform",
        userVerification: "required",
      },
      timeout: 60_000,
    },
  })) as PublicKeyCredential | null;

  if (!cred) return false;
  localStorage.setItem(`ajopay_bio_${user.id}`, bufToBase64Url(cred.rawId));
  return true;
}

export async function verifyBiometric(userId: string): Promise<boolean> {
  const savedId = localStorage.getItem(`ajopay_bio_${userId}`);
  if (!savedId || !navigator.credentials) return false;

  const challenge = crypto.getRandomValues(new Uint8Array(32));
  const assertion = await navigator.credentials.get({
    publicKey: {
      challenge,
      rpId: window.location.hostname,
      allowCredentials: [
        {
          type: "public-key",
          id: base64UrlToBuf(savedId),
        },
      ],
      userVerification: "required",
      timeout: 60_000,
    },
  });

  return Boolean(assertion);
}

export function disableBiometric(userId: string) {
  localStorage.removeItem(`ajopay_bio_${userId}`);
}
