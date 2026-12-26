import nacl from 'tweetnacl'
import { encodeBase64, decodeBase64, decodeUTF8, encodeUTF8 } from 'tweetnacl-util'

/**
 * E2E chat crypto — nacl.box (Curve25519-XSalsa20-Poly1305). Each account
 * keeps a keypair; only the public half is ever uploaded to the server. A
 * single ciphertext per message works for BOTH sides because X25519 ECDH is
 * symmetric: scalarmult(myPriv, theirPub) === scalarmult(theirPriv, myPub).
 * So decrypting your own sent message uses the SAME call shape as decrypting
 * one you received — (their public key, my private key) — never your own
 * public key.
 *
 * KNOWN TRADEOFFS (see docs/ROADMAP.md Phase 24 notes):
 * - The private key lives in localStorage, unwrapped, single-device only.
 *   Clearing site data or switching browsers loses it — and since ciphertext
 *   is bound to that specific keypair, all history becomes permanently
 *   undecryptable. There is no "recover" path by design.
 * - Static keypair, no forward secrecy / ratcheting. Still genuine E2E: the
 *   server only ever stores/relays ciphertext, never a private key.
 */

const STORAGE_PREFIX = 'pos_chat_kp_'

function keyFor(userId) {
  return `${STORAGE_PREFIX}${userId}`
}

export function generateKeypair() {
  const kp = nacl.box.keyPair()
  return {
    publicKey: encodeBase64(kp.publicKey),
    secretKey: encodeBase64(kp.secretKey),
  }
}

/** Reads the local keypair for `userId`, generating + persisting one if absent. */
export function loadOrCreateKeypair(userId) {
  try {
    const raw = localStorage.getItem(keyFor(userId))
    if (raw) return JSON.parse(raw)
  } catch {
    // fall through and generate a fresh one
  }
  const kp = generateKeypair()
  try {
    localStorage.setItem(keyFor(userId), JSON.stringify(kp))
  } catch {
    // localStorage unavailable (private mode etc.) — key just won't persist
  }
  return kp
}

/** Returns the locally-stored keypair, or null if one hasn't been created yet. */
export function getStoredKeypair(userId) {
  try {
    const raw = localStorage.getItem(keyFor(userId))
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export function encryptMessage(plaintext, peerPublicKeyB64, mySecretKeyB64) {
  const nonce = nacl.randomBytes(nacl.box.nonceLength)
  const box = nacl.box(
    decodeUTF8(plaintext),
    nonce,
    decodeBase64(peerPublicKeyB64),
    decodeBase64(mySecretKeyB64),
  )
  return { ciphertext: encodeBase64(box), nonce: encodeBase64(nonce) }
}

/** peerPublicKeyB64 is always "the other participant in the conversation" — even for your own sent messages. */
export function decryptMessage(ciphertextB64, nonceB64, peerPublicKeyB64, mySecretKeyB64) {
  const opened = nacl.box.open(
    decodeBase64(ciphertextB64),
    decodeBase64(nonceB64),
    decodeBase64(peerPublicKeyB64),
    decodeBase64(mySecretKeyB64),
  )
  if (!opened) return null
  return encodeUTF8(opened)
}
