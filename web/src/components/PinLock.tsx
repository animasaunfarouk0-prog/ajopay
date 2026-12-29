import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { api, clearSession, getSession } from "../lib/api";
import { hasBiometricEnabled, verifyBiometric } from "../lib/biometrics";
import Logo from "./Logo";

const IDLE_MS = 2 * 60 * 1000; // Lock after 2 minutes of inactivity
const LAST_ACTIVE_KEY = "ajopay_last_active";

function isIdleExpired(): boolean {
  const last = Number(localStorage.getItem(LAST_ACTIVE_KEY) || 0);
  return last > 0 && Date.now() - last >= IDLE_MS;
}

// A new key per account, so no lock state carries over between users
export default function PinLock() {
  useLocation(); // re-check the session on every page change
  const userId = getSession()?.user.id;
  return <Lock key={userId ?? "guest"} />;
}

function Lock() {
  const { pathname } = useLocation();
  const session = getSession();
  const userId = session?.user.id;
  const storageKey = userId ? `ajopay_has_pin_${userId}` : "";

  const [hasPin, setHasPin] = useState<boolean>(() =>
    storageKey ? localStorage.getItem(storageKey) === "1" : false,
  );
  const [locked, setLocked] = useState<boolean>(() => {
    if (!userId) return false;
    const pinSet = localStorage.getItem(`ajopay_has_pin_${userId}`) === "1";
    if (!pinSet) return true;
    return isIdleExpired();
  });
  const [step, setStep] = useState<
    "verify-old" | "create" | "confirm" | "unlock"
  >(() => (hasPin ? "unlock" : "create"));
  const [changing, setChanging] = useState(false);
  const [digits, setDigits] = useState("");
  const [oldPin, setOldPin] = useState("");
  const [firstPin, setFirstPin] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const hiddenAt = useRef<number | null>(null);

  const canUseBiometric = Boolean(userId && hasBiometricEnabled(userId));

  const markActive = () => {
    localStorage.setItem(LAST_ACTIVE_KEY, String(Date.now()));
  };

  const triggerFingerprint = async () => {
    if (!userId || !hasBiometricEnabled(userId) || busy) return;
    try {
      setBusy(true);
      setError("");
      const ok = await verifyBiometric(userId);
      if (ok) {
        markActive();
        setDigits("");
        setLocked(false);
      }
    } catch (err) {
      const msg = (err as Error).message || "";
      if (
        !msg.toLowerCase().includes("abort") &&
        !msg.toLowerCase().includes("cancel")
      ) {
        setError("Fingerprint failed. Enter your 4-digit PIN instead.");
      }
    } finally {
      setBusy(false);
    }
  };

  // Re-check session & server PIN status whenever route changes
  useEffect(() => {
    if (!userId) {
      setLocked(false);
      return;
    }

    const localFlag = localStorage.getItem(`ajopay_has_pin_${userId}`) === "1";
    if (localFlag) {
      setHasPin(true);
      if (!locked) markActive();
      return;
    }

    // Check server so logging in on a new device asks to UNLOCK instead of CREATE
    api<{ pinHash?: string | null; hasPin?: boolean }>("/auth/me")
      .then((me) => {
        const serverHasPin = Boolean(me.hasPin ?? me.pinHash);
        if (serverHasPin) {
          localStorage.setItem(`ajopay_has_pin_${userId}`, "1");
          setHasPin(true);
          setStep("unlock");
          setLocked(true);
        } else {
          setStep("create");
          setLocked(true);
        }
      })
      .catch(() => {
        setStep("create");
        setLocked(true);
      });
  }, [userId, pathname, locked]);

  // Listen for "Change PIN" trigger from Account page
  useEffect(() => {
    const onChangePin = () => {
      setDigits("");
      setOldPin("");
      setFirstPin("");
      setError("");
      setChanging(true);
      setStep(hasPin ? "verify-old" : "create");
      setLocked(true);
    };
    window.addEventListener("ajopay:change-pin", onChangePin);
    return () => window.removeEventListener("ajopay:change-pin", onChangePin);
  }, [hasPin]);

  // Track inactivity & app backgrounding
  useEffect(() => {
    if (!userId || !hasPin) return;

    let timer: ReturnType<typeof setTimeout>;
    const resetTimer = () => {
      if (!locked) markActive();
      clearTimeout(timer);
      timer = setTimeout(() => {
        setDigits("");
        setError("");
        setChanging(false);
        setStep("unlock");
        setLocked(true);
      }, IDLE_MS);
    };

    const onVisibility = () => {
      if (document.hidden) {
        hiddenAt.current = Date.now();
        markActive();
      } else if (hiddenAt.current && Date.now() - hiddenAt.current >= IDLE_MS) {
        setDigits("");
        setError("");
        setChanging(false);
        setStep("unlock");
        setLocked(true);
      }
    };

    const events = ["touchstart", "mousedown", "keydown", "scroll"];
    events.forEach((ev) =>
      window.addEventListener(ev, resetTimer, { passive: true }),
    );
    document.addEventListener("visibilitychange", onVisibility);
    resetTimer();

    return () => {
      clearTimeout(timer);
      events.forEach((ev) => window.removeEventListener(ev, resetTimer));
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [userId, hasPin, locked]);

  if (!session || !locked) return null;

  const handleDigit = (d: string) => {
    if (busy || digits.length >= 4) return;
    const next = digits + d;
    setDigits(next);
    setError("");

    if (next.length === 4) {
      setTimeout(() => processPin(next), 120);
    }
  };

  const processPin = async (code: string) => {
    if (step === "verify-old") {
      setOldPin(code);
      setDigits("");
      setStep("create");
      return;
    }

    if (step === "create") {
      setFirstPin(code);
      setDigits("");
      setStep("confirm");
      return;
    }

    if (step === "confirm") {
      if (code !== firstPin) {
        setError("PINs did not match. Try again.");
        setDigits("");
        setFirstPin("");
        setStep("create");
        return;
      }
      try {
        setBusy(true);
        await api("/auth/pin", {
          pin: code,
          currentPin: changing ? oldPin : undefined,
        });
        localStorage.setItem(storageKey, "1");
        markActive();
        setHasPin(true);
        setDigits("");
        setOldPin("");
        setFirstPin("");
        setChanging(false);
        setLocked(false);
      } catch (err) {
        const msg = (err as Error).message;
        if (msg.includes("Current PIN is required")) {
          localStorage.setItem(storageKey, "1");
          setHasPin(true);
          setChanging(false);
          setDigits("");
          setFirstPin("");
          setError("You already have a PIN set. Enter it to unlock.");
          setStep("unlock");
          return;
        }
        setError(msg);
        setDigits("");
        setFirstPin("");
        setStep(changing ? "verify-old" : "create");
      } finally {
        setBusy(false);
      }
      return;
    }

    if (step === "unlock") {
      try {
        setBusy(true);
        await api("/auth/pin/verify", { pin: code });
        markActive();
        setDigits("");
        setLocked(false);
      } catch (err) {
        const msg = (err as Error).message;
        setDigits("");
        if (msg.includes("create a 4-digit transaction PIN")) {
          // This account has no PIN yet, so let the user create one
          localStorage.removeItem(storageKey);
          setHasPin(false);
          setError("");
          setStep("create");
        } else {
          setError(msg);
        }
      } finally {
        setBusy(false);
      }
    }
  };

  const handleLogout = () => {
    localStorage.removeItem(LAST_ACTIVE_KEY);
    clearSession();
    window.location.assign("/login");
  };

  const handleCancelChange = () => {
    markActive();
    setDigits("");
    setOldPin("");
    setFirstPin("");
    setError("");
    setChanging(false);
    setLocked(false);
  };

  const titles = {
    "verify-old": "Enter your current PIN",
    create: changing ? "Enter your new 4-digit PIN" : "Create a 4-digit PIN",
    confirm: "Confirm your 4-digit PIN",
    unlock: `Welcome back, ${session.user.name.split(" ")[0]}`,
  };

  const subtitles = {
    "verify-old": "Verify your existing PIN before setting a new one",
    create: changing
      ? "Choose a new 4-digit transaction & unlock PIN"
      : "Set a 4-digit PIN to protect your wallet",
    confirm: "Re-enter your PIN to finish setup",
    unlock: busy
      ? "Verifying…"
      : "Enter your 4-digit PIN or use fingerprint to unlock",
  };

  return (
    <div className="fixed inset-0 z-50 mx-auto flex max-w-md flex-col justify-between bg-navy p-6 text-white">
      <div className="pt-4">
        <Logo light />
        <h1 className="mt-8 text-2xl font-bold">{titles[step]}</h1>
        <p className="mt-1 text-sm text-blue-200">{subtitles[step]}</p>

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

        {step === "unlock" && canUseBiometric && (
          <button
            type="button"
            disabled={busy}
            onClick={triggerFingerprint}
            className="mx-auto mt-6 flex items-center gap-2 rounded-full bg-white/15 px-5 py-2.5 text-sm font-semibold text-white active:bg-white/25 disabled:opacity-50"
          >
            <span></span> Use Fingerprint
          </button>
        )}

        {error && (
          <p className="mt-4 text-center text-sm font-semibold text-red-300">
            {error}
          </p>
        )}
      </div>

      {/* Numeric Keypad */}
      <div className="pb-4">
        <div className="grid grid-cols-3 gap-3 text-center text-2xl font-bold">
          {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((num) => (
            <button
              key={num}
              type="button"
              disabled={busy}
              onClick={() => handleDigit(num)}
              className="rounded-2xl bg-white/10 py-4 active:bg-white/25 disabled:opacity-50"
            >
              {num}
            </button>
          ))}
          {changing ? (
            <button
              type="button"
              disabled={busy}
              onClick={handleCancelChange}
              className="rounded-2xl py-4 text-xs font-semibold text-blue-200 underline"
            >
              Cancel
            </button>
          ) : (
            <button
              type="button"
              disabled={busy}
              onClick={handleLogout}
              className="rounded-2xl py-4 text-xs font-semibold text-blue-200 underline"
            >
              Sign out
            </button>
          )}
          <button
            type="button"
            disabled={busy}
            onClick={() => handleDigit("0")}
            className="rounded-2xl bg-white/10 py-4 active:bg-white/25 disabled:opacity-50"
          >
            0
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => setDigits((prev) => prev.slice(0, -1))}
            className="rounded-2xl bg-white/10 py-4 text-xl active:bg-white/25 disabled:opacity-50"
            aria-label="Backspace"
          >
            ⌫
          </button>
        </div>
      </div>
    </div>
  );
}