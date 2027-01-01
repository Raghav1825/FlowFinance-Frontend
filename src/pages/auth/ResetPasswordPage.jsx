import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { ArrowLeft, Eye, EyeOff, Loader2, RefreshCw } from "lucide-react";
import AuthLayout from "../../components/auth/AuthLayout";
import OtpInput from "../../components/auth/OtpInput";
import authService from "../../services/authService";

const RESEND_COOLDOWN_SECONDS = 30;

export default function ResetPasswordPage() {
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState(location.state?.email || "");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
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

    if (newPassword.length < 6) {
      toast.error("New password must be at least 6 characters long.");
      return;
    }

    if (newPassword !== confirmPassword) {
      toast.error("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      const response = await authService.resetPassword({
        email: trimmedEmail,
        otp,
        newPassword,
      });
      toast.success(
        response?.message || "Password reset successfully! Please sign in."
      );
      navigate("/login", { replace: true });
    } catch (error) {
      toast.error(
        error?.message || "Failed to reset password. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      toast.error("Please enter your email address first.");
      return;
    }

    setResending(true);
    try {
      const response = await authService.forgotPassword({
        email: trimmedEmail,
      });
      toast.success(response?.message || "New OTP sent to your email.");
      setOtp("");
      setCooldown(RESEND_COOLDOWN_SECONDS);
    } catch (error) {
      toast.error(error?.message || "Failed to resend OTP.");
    } finally {
      setResending(false);
    }
  };

  return (
    <AuthLayout
      title="Reset Password"
      subtitle="Enter the 6-digit code and choose a new password"
      footerText="The reset code expires in 10 minutes."
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {/* Email */}
        <div>
          <label
            htmlFor="reset-email"
            className="mb-1.5 block text-sm font-medium text-dark-navy dark:text-cream/90"
          >
            Email
          </label>
          <input
            id="reset-email"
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
          <div className="mb-2 flex items-center justify-between">
            <label className="text-sm font-medium text-dark-navy dark:text-cream/90">
              Reset OTP
            </label>
            <button
              type="button"
              onClick={handleResend}
              disabled={resending || cooldown > 0}
              className="inline-flex items-center gap-1 text-xs font-semibold text-primary-blue transition-colors hover:text-deep-blue disabled:cursor-not-allowed disabled:opacity-50 dark:text-cream dark:hover:text-white"
            >
              <RefreshCw
                className={`h-3 w-3 ${resending ? "animate-spin" : ""}`}
              />
              <span>
                {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend OTP"}
              </span>
            </button>
          </div>
          <OtpInput value={otp} onChange={setOtp} disabled={submitting} />
        </div>

        {/* New Password */}
        <div>
          <label
            htmlFor="reset-password"
            className="mb-1.5 block text-sm font-medium text-dark-navy dark:text-cream/90"
          >
            New Password
          </label>
          <div className="relative">
            <input
              id="reset-password"
              type={showNewPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder="••••••••"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              disabled={submitting}
              className="w-full rounded-xl border border-dark-navy/15 bg-white py-3 pr-11 pl-4 text-sm text-dark-navy placeholder:text-dark-navy/40 transition-colors focus:border-primary-blue focus:ring-2 focus:ring-primary-blue/20 focus:outline-none disabled:opacity-60 dark:border-white/15 dark:bg-dark-navy/60 dark:text-white dark:placeholder:text-white/40 dark:focus:border-cream/60 dark:focus:ring-cream/20"
            />
            <button
              type="button"
              onClick={() => setShowNewPassword((prev) => !prev)}
              aria-label={showNewPassword ? "Hide password" : "Show password"}
              className="absolute inset-y-0 right-0 flex items-center pr-3.5 text-dark-navy/50 transition-colors hover:text-dark-navy dark:text-white/50 dark:hover:text-white"
            >
              {showNewPassword ? (
                <EyeOff className="h-4.5 w-4.5" />
              ) : (
                <Eye className="h-4.5 w-4.5" />
              )}
            </button>
          </div>
        </div>

        {/* Confirm New Password */}
        <div>
          <label
            htmlFor="reset-confirm-password"
            className="mb-1.5 block text-sm font-medium text-dark-navy dark:text-cream/90"
          >
            Confirm New Password
          </label>
          <div className="relative">
            <input
              id="reset-confirm-password"
              type={showConfirmPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder="••••••••"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              disabled={submitting}
              className="w-full rounded-xl border border-dark-navy/15 bg-white py-3 pr-11 pl-4 text-sm text-dark-navy placeholder:text-dark-navy/40 transition-colors focus:border-primary-blue focus:ring-2 focus:ring-primary-blue/20 focus:outline-none disabled:opacity-60 dark:border-white/15 dark:bg-dark-navy/60 dark:text-white dark:placeholder:text-white/40 dark:focus:border-cream/60 dark:focus:ring-cream/20"
            />
            <button
              type="button"
              onClick={() => setShowConfirmPassword((prev) => !prev)}
              aria-label={
                showConfirmPassword
                  ? "Hide confirm password"
                  : "Show confirm password"
              }
              className="absolute inset-y-0 right-0 flex items-center pr-3.5 text-dark-navy/50 transition-colors hover:text-dark-navy dark:text-white/50 dark:hover:text-white"
            >
              {showConfirmPassword ? (
                <EyeOff className="h-4.5 w-4.5" />
              ) : (
                <Eye className="h-4.5 w-4.5" />
              )}
            </button>
          </div>
        </div>

        {/* Reset Button */}
        <button
          type="submit"
          disabled={submitting}
          className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-primary-blue px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-primary-blue/30 transition-all hover:bg-deep-blue active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-65"
        >
          {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
          <span>{submitting ? "Resetting..." : "Reset Password"}</span>
        </button>
      </form>

      <div className="mt-6 text-center">
        <Link
          to="/login"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-primary-blue transition-colors hover:text-deep-blue dark:text-cream dark:hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Sign In</span>
        </Link>
      </div>
    </AuthLayout>
  );
}
