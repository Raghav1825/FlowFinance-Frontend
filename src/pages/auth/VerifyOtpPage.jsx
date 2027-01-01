import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { ArrowLeft, Loader2, RefreshCw } from "lucide-react";
import AuthLayout from "../../components/auth/AuthLayout";
import OtpInput from "../../components/auth/OtpInput";
import { useAuth } from "../../context/AuthContext";
import authService from "../../services/authService";

const RESEND_COOLDOWN_SECONDS = 30;

export default function VerifyOtpPage() {
  const { verifyEmail } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState(location.state?.email || "");
  const [otp, setOtp] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const timer = setInterval(() => {
      setCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmedEmail = email.trim();

    if (!trimmedEmail) {
      toast.error("Please enter your email address.");
      return;
    }

    if (otp.length !== 6) {
      toast.error("Please enter the complete 6-digit OTP code.");
      return;
    }

    setSubmitting(true);
    try {
      const response = await verifyEmail({ email: trimmedEmail, otp });
      toast.success(response?.message || "Email verified successfully!");
      navigate("/", { replace: true });
    } catch (error) {
      toast.error(error?.message || "Invalid or expired OTP code.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      toast.error("Please enter your email address to resend the OTP.");
      return;
    }

    setResending(true);
    try {
      const response = await authService.resendVerificationOtp({
        email: trimmedEmail,
      });
      toast.success(
        response?.message || "Verification OTP resent to your email."
      );
      setOtp("");
      setCooldown(RESEND_COOLDOWN_SECONDS);
    } catch (error) {
      toast.error(error?.message || "Failed to resend OTP. Please try again.");
    } finally {
      setResending(false);
    }
  };

  return (
    <AuthLayout
      title="Verify Your Email"
      subtitle="Enter the 6-digit code sent to your inbox"
      footerText="The verification code expires in 10 minutes."
    >
      <form onSubmit={handleSubmit} className="space-y-5" noValidate>
        {/* Email (pre-filled from signup/login, editable if navigated directly) */}
        <div>
          <label
            htmlFor="verify-email"
            className="mb-1.5 block text-sm font-medium text-dark-navy dark:text-cream/90"
          >
            Email
          </label>
          <input
            id="verify-email"
            type="email"
            autoComplete="email"
            placeholder="your@email.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={submitting}
            className="w-full rounded-xl border border-dark-navy/15 bg-white px-4 py-3 text-sm text-dark-navy placeholder:text-dark-navy/40 transition-colors focus:border-primary-blue focus:ring-2 focus:ring-primary-blue/20 focus:outline-none disabled:opacity-60 dark:border-white/15 dark:bg-dark-navy/60 dark:text-white dark:placeholder:text-white/40 dark:focus:border-cream/60 dark:focus:ring-cream/20"
          />
        </div>

        {/* 6-digit OTP */}
        <div>
          <label className="mb-2 block text-sm font-medium text-dark-navy dark:text-cream/90">
            Verification Code
          </label>
          <OtpInput value={otp} onChange={setOtp} disabled={submitting} />
        </div>

        {/* Verify Button */}
        <button
          type="submit"
          disabled={submitting || otp.length !== 6}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary-blue px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-primary-blue/30 transition-all hover:bg-deep-blue active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-65"
        >
          {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
          <span>{submitting ? "Verifying..." : "Verify Email"}</span>
        </button>
      </form>

      {/* Resend OTP */}
      <div className="mt-6 flex flex-col items-center gap-3 text-sm">
        <p className="text-dark-navy/65 dark:text-cream/70">
          Didn&apos;t receive the code?
        </p>
        <button
          type="button"
          onClick={handleResend}
          disabled={resending || cooldown > 0}
          className="inline-flex items-center gap-1.5 font-semibold text-primary-blue transition-colors hover:text-deep-blue disabled:cursor-not-allowed disabled:opacity-50 dark:text-cream dark:hover:text-white"
        >
          <RefreshCw
            className={`h-4 w-4 ${resending ? "animate-spin" : ""}`}
          />
          <span>
            {resending
              ? "Sending..."
              : cooldown > 0
                ? `Resend OTP in ${cooldown}s`
                : "Resend OTP"}
          </span>
        </button>

        <Link
          to="/login"
          className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-dark-navy/60 transition-colors hover:text-dark-navy dark:text-white/60 dark:hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Sign In</span>
        </Link>
      </div>
    </AuthLayout>
  );
}
