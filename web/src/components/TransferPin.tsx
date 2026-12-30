import { useState } from 'react'
import { api } from '../lib/api'
import Button from './Button'
import PinPrompt from './PinPrompt'
import { notify } from './Popups'

type Step = 'old' | 'new' | 'confirm'

export default function TransferPin({ hasPin, onDone }: { hasPin: boolean; onDone: () => void }) {
  const [step, setStep] = useState<Step | null>(null)
  const [oldPin, setOldPin] = useState('')
  const [newPin, setNewPin] = useState('')

  async function next(pin: string) {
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

  const titles = { old: 'Current transfer PIN', new: 'New 4-digit transfer PIN', confirm: 'Confirm transfer PIN' }

  return (
    <>
      <Button variant="secondary" onClick={() => setStep(hasPin ? 'old' : 'new')}>
        {hasPin ? 'Change transfer PIN' : 'Set transfer PIN'}
      </Button>
      {step && <PinPrompt key={step} title={titles[step]} onConfirm={next} onCancel={() => setStep(null)} />}
    </>
  )
}
