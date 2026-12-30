import { useState } from 'react'
import { api } from '../lib/api'
import { enableTransferBio } from '../lib/transferBio'
import Button from './Button'
import PinPrompt from './PinPrompt'
import { notify } from './Popups'
import Input from './Input'

type Step = 'old' | 'new' | 'confirm' | 'bio'

export default function TransferPin({ hasPin, onDone }: { hasPin: boolean; onDone: () => void }) {
  const [step, setStep] = useState<Step | null>(null)
  const [oldPin, setOldPin] = useState('')
  const [newPin, setNewPin] = useState('')
  const [forgot, setForgot] = useState(false)

  async function next(pin: string) {
    if (step === 'bio') {
      setStep(null)
      try { await enableTransferBio(pin); notify('Fingerprint enabled for transfers', 'success') }
      catch (err) { notify((err as Error).name === 'NotAllowedError' ? "Fingerprint wasn't confirmed." : (err as Error).message) }
      return
    }
    if (step === 'old') { setOldPin(pin); setStep('new'); return }
    if (step === 'new') { setNewPin(pin); setStep('confirm'); return }
    setStep(null)
    if (pin !== newPin) { notify('PINs did not match. Try again.'); return }
    try {
      await api('/auth/pin', { pin, currentPin: hasPin ? oldPin : undefined })
      notify('Transfer PIN saved', 'success')
      onDone()
    } catch (err) {
      notify((err as Error).message)
    }
  }

  const titles = {
    old: 'Current transfer PIN',
    new: 'New 4-digit transfer PIN',
    confirm: 'Confirm transfer PIN',
    bio: 'Enter your transfer PIN',
  }

  return (
    <>
      <Button variant="secondary" onClick={() => setStep(hasPin ? 'old' : 'new')}>
        {hasPin ? 'Change transfer PIN' : 'Set transfer PIN'}
      </Button>
      {step && (
        <PinPrompt
          key={step}
          title={titles[step]}
          onConfirm={next}
          onCancel={() => setStep(null)}
          onForgot={step === 'old' ? () => { setStep(null); setForgot(true) } : undefined}
        />
      )}
      {hasPin && (
        <button type="button" className="w-full text-sm underline" onClick={() => setForgot(!forgot)}>
          Forgot transfer PIN?
        </button>
      )}
      {hasPin && forgot && (
        <form
          className="space-y-2"
          onSubmit={async (e) => {
            e.preventDefault()
            try {
              await api('/auth/pin/reset', { password: new FormData(e.currentTarget).get('password') })
              setForgot(false)
              onDone()
              notify('PIN cleared. Now set a new transfer PIN.', 'success')
            } catch (err) {
              notify((err as Error).message)
            }
          }}
        >
          <Input label="Your login password" name="password" type="password" required />
          <Button type="submit">Reset transfer PIN</Button>
        </form>
      )}
      {hasPin && (
        <Button variant="secondary" onClick={() => setStep('bio')}>
          Enable fingerprint for transfers
        </Button>
      )}
    </>
  )
}
