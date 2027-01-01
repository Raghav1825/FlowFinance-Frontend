import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { ArrowLeft, Loader2 } from "lucide-react";
import AuthLayout from "../../components/auth/AuthLayout";
import authService from "../../services/authService";

export default function ForgotPasswordPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmedEmail = email.trim();

    if (!trimmedEmail) {
      toast.error("Please enter your email address.");
      return;
    }

    setSubmitting(true);
    try {
      const response = await authService.forgotPassword({
        email: trimmedEmail,
      });
      toast.success(
        response?.message || "Password reset OTP sent to your email."
      );
      navigate("/reset-password", { state: { email: trimmedEmail } });
    } catch (error) {
      toast.error(
        error?.message || "Failed to send reset OTP. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Forgot Password"
      subtitle="Enter your email and we'll send a 6-digit reset code"
      footerText="The reset code expires in 10 minutes."
    >
      <form onSubmit={handleSubmit} className="space-y-5" noValidate>
        <div>
          <label
            htmlFor="forgot-email"
            className="mb-1.5 block text-sm font-medium text-dark-navy dark:text-cream/90"
          >
            Email
          </label>
          <input
            id="forgot-email"
            type="email"
            autoComplete="email"
            placeholder="your@email.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={submitting}
            className="w-full rounded-xl border border-dark-navy/15 bg-white px-4 py-3 text-sm text-dark-navy placeholder:text-dark-navy/40 transition-colors focus:border-primary-blue focus:ring-2 focus:ring-primary-blue/20 focus:outline-none disabled:opacity-60 dark:border-white/15 dark:bg-dark-navy/60 dark:text-white dark:placeholder:text-white/40 dark:focus:border-cream/60 dark:focus:ring-cream/20"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary-blue px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-primary-blue/30 transition-all hover:bg-deep-blue active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-65"
        >
          {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
          <span>{submitting ? "Sending Code..." : "Send Reset OTP"}</span>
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
