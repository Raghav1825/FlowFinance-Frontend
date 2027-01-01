import { useRef } from "react";

const OTP_LENGTH = 6;

export default function OtpInput({ value = "", onChange, disabled = false }) {
  const inputRefs = useRef([]);

  const digits = Array.from({ length: OTP_LENGTH }, (_, idx) => value[idx] || "");

  const focusIndex = (idx) => {
    const el = inputRefs.current[idx];
    if (el) el.focus();
  };

  const handleChange = (index, e) => {
    const raw = e.target.value.replace(/\D/g, "");
    if (!raw) {
      const next = digits.slice();
      next[index] = "";
      onChange(next.join(""));
      return;
    }

    const next = digits.slice();
    const chars = raw.slice(0, OTP_LENGTH - index).split("");
    chars.forEach((ch, offset) => {
      next[index + offset] = ch;
    });
    onChange(next.join(""));

    const nextFocus = Math.min(index + chars.length, OTP_LENGTH - 1);
    focusIndex(nextFocus);
  };

  const handleKeyDown = (index, e) => {
    if (e.key === "Backspace") {
      if (digits[index]) {
        const next = digits.slice();
        next[index] = "";
        onChange(next.join(""));
      } else if (index > 0) {
        focusIndex(index - 1);
      }
    } else if (e.key === "ArrowLeft" && index > 0) {
      focusIndex(index - 1);
    } else if (e.key === "ArrowRight" && index < OTP_LENGTH - 1) {
      focusIndex(index + 1);
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const pasted = e.clipboardData
      .getData("text")
      .replace(/\D/g, "")
      .slice(0, OTP_LENGTH);
    if (!pasted) return;
    onChange(pasted);
    focusIndex(Math.min(pasted.length, OTP_LENGTH - 1));
  };

  return (
    <div
      className="flex items-center justify-between gap-2 sm:gap-3"
      onPaste={handlePaste}
    >
      {digits.map((digit, index) => (
        <input
          key={index}
          ref={(el) => {
            inputRefs.current[index] = el;
          }}
          type="text"
          inputMode="numeric"
          autoComplete={index === 0 ? "one-time-code" : "off"}
          maxLength={1}
          disabled={disabled}
          value={digit}
          onChange={(e) => handleChange(index, e)}
          onKeyDown={(e) => handleKeyDown(index, e)}
          aria-label={`OTP digit ${index + 1}`}
          className="h-12 w-11 rounded-xl border border-dark-navy/15 bg-white text-center text-lg font-bold text-dark-navy transition-colors focus:border-primary-blue focus:ring-2 focus:ring-primary-blue/20 focus:outline-none disabled:opacity-50 sm:h-14 sm:w-12 dark:border-white/15 dark:bg-dark-navy/60 dark:text-white dark:focus:border-cream/60 dark:focus:ring-cream/20"
        />
      ))}
    </div>
  );
}
