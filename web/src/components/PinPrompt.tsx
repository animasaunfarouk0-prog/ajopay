import { useState } from "react";
import { approveWithFingerprint, hasTransferBio } from "../lib/transferBio";
import { notify } from "./Popups";

export default function PinPrompt({
  title,
  subtitle,
  onConfirm,
  onCancel,
  onForgot,
  fingerprint,
}: {
  title: string;
  subtitle?: string;
  onConfirm: (pin: string) => void;
  onCancel: () => void;
  onForgot?: () => void;
  fingerprint?: boolean;
}) {
  const [digits, setDigits] = useState("");

  const handleDigit = (d: string) => {
    if (digits.length >= 4) return;
    const next = digits + d;
    setDigits(next);
    if (next.length === 4) {
      setTimeout(() => onConfirm(next), 120);
    }
  };

  return (
    <div className="fixed inset-0 z-50 !mt-0 mx-auto flex max-w-md touch-none flex-col justify-between bg-navy p-6 text-white">
      <div className="pt-6 text-center">
        <p className="text-xs font-semibold uppercase tracking-wider text-blue-200">
          Authorize Transaction
        </p>
        <h2 className="mt-2 text-2xl font-bold">{title}</h2>
        {subtitle && <p className="mt-1 text-sm text-blue-200">{subtitle}</p>}

        {/* 4 PIN dots */}
        <div className="mt-8 flex justify-center gap-4">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className={`h-4 w-4 rounded-full border-2 border-white transition-all ${
                i < digits.length ? "scale-110 bg-white" : "bg-transparent"
              }`}
            />
          ))}
        </div>

        {onForgot && (
          <button type="button" onClick={onForgot} className="mt-6 text-sm underline">
            Forgot transfer PIN?
          </button>
        )}

        {fingerprint && hasTransferBio() && (
          <button
            type="button"
            className="mx-auto mt-6 block rounded-full bg-white/15 px-5 py-2.5 text-sm"
            onClick={async () => {
              try {
                onConfirm(await approveWithFingerprint());
              } catch {
                notify("Fingerprint wasn't confirmed. Use your PIN.");
              }
            }}
          >
            Use fingerprint
          </button>
        )}
      </div>

      {/* Numeric Keypad */}
      <div className="pb-4">
        <div className="grid grid-cols-3 gap-3 text-center text-2xl font-bold">
          {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((num) => (
            <button
              key={num}
              type="button"
              onClick={() => handleDigit(num)}
              className="rounded-2xl bg-white/10 py-4 active:bg-white/25"
            >
              {num}
            </button>
          ))}
          <button
            type="button"
            onClick={onCancel}
            className="rounded-2xl py-4 text-xs font-semibold text-blue-200 underline"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => handleDigit("0")}
            className="rounded-2xl bg-white/10 py-4 active:bg-white/25"
          >
            0
          </button>
          <button
            type="button"
            onClick={() => setDigits((prev) => prev.slice(0, -1))}
            className="rounded-2xl bg-white/10 py-4 text-xl active:bg-white/25"
            aria-label="Backspace"
          >
            ⌫
          </button>
        </div>
      </div>
    </div>
  );
}
