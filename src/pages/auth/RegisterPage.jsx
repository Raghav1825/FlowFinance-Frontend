import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { GoogleLogin } from "@react-oauth/google";
import toast from "react-hot-toast";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import AuthLayout from "../../components/auth/AuthLayout";
import { useAuth } from "../../context/AuthContext";

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();

    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim();

    if (!trimmedName || !trimmedEmail || !password || !confirmPassword) {
      toast.error("Please fill in all fields.");
      return;
    }

    if (password.length < 6) {
      toast.error("Password must be at least 6 characters long.");
      return;
    }

    if (password !== confirmPassword) {
      toast.error("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      const response = await register({
        fullName: trimmedName,
        email: trimmedEmail,
        password,
      });

      const registeredEmail = response?.data?.email || trimmedEmail;
      toast.success(
        response?.message || "OTP sent to your email. Please verify your account."
      );
      navigate("/verify-email", { state: { email: registeredEmail } });
    } catch (error) {
      toast.error(error?.message || "Registration failed. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSuccess = async (credentialResponse) => {
    const idToken = credentialResponse?.credential;
    if (!idToken) {
      toast.error("Google sign-up did not return a valid token.");
      return;
    }

    setSubmitting(true);
    try {
      const response = await register({ authProvider: "google", idToken });
      toast.success(
        response?.message || "Account authenticated with Google!"
      );
      navigate("/", { replace: true });
    } catch (error) {
      toast.error(error?.message || "Google sign-up failed. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleError = () => {
    toast.error("Google sign-up was cancelled or failed. Please try again.");
  };

  return (
    <AuthLayout
      title="Create Account"
      subtitle="Start your financial journey today"
      footerText="By creating an account, you agree to our Terms of Service and Privacy Policy"
    >
      <form onSubmit={handleSubmit} className="space-y-3" noValidate>
        {/* Full Name */}
        <div>
          <label
            htmlFor="register-name"
            className="mb-1.5 block text-sm font-medium text-dark-navy dark:text-cream/90"
          >
            Full Name
          </label>
          <input
            id="register-name"
            type="text"
            autoComplete="name"
            placeholder="John Doe"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            disabled={submitting}
            className="w-full rounded-xl border border-dark-navy/15 bg-white px-4 py-3 text-sm text-dark-navy placeholder:text-dark-navy/40 transition-colors focus:border-primary-blue focus:ring-2 focus:ring-primary-blue/20 focus:outline-none disabled:opacity-60 dark:border-white/15 dark:bg-dark-navy/60 dark:text-white dark:placeholder:text-white/40 dark:focus:border-cream/60 dark:focus:ring-cream/20"
          />
        </div>

        {/* Email */}
        <div>
          <label
            htmlFor="register-email"
            className="mb-1.5 block text-sm font-medium text-dark-navy dark:text-cream/90"
          >
            Email
          </label>
          <input
            id="register-email"
            type="email"
            autoComplete="email"
            placeholder="your@email.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={submitting}
            className="w-full rounded-xl border border-dark-navy/15 bg-white px-4 py-3 text-sm text-dark-navy placeholder:text-dark-navy/40 transition-colors focus:border-primary-blue focus:ring-2 focus:ring-primary-blue/20 focus:outline-none disabled:opacity-60 dark:border-white/15 dark:bg-dark-navy/60 dark:text-white dark:placeholder:text-white/40 dark:focus:border-cream/60 dark:focus:ring-cream/20"
          />
        </div>

        {/* Password */}
        <div>
          <label
            htmlFor="register-password"
            className="mb-1.5 block text-sm font-medium text-dark-navy dark:text-cream/90"
          >
            Password
          </label>
          <div className="relative">
            <input
              id="register-password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={submitting}
              className="w-full rounded-xl border border-dark-navy/15 bg-white py-3 pr-11 pl-4 text-sm text-dark-navy placeholder:text-dark-navy/40 transition-colors focus:border-primary-blue focus:ring-2 focus:ring-primary-blue/20 focus:outline-none disabled:opacity-60 dark:border-white/15 dark:bg-dark-navy/60 dark:text-white dark:placeholder:text-white/40 dark:focus:border-cream/60 dark:focus:ring-cream/20"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute inset-y-0 right-0 flex items-center pr-3.5 text-dark-navy/50 transition-colors hover:text-dark-navy dark:text-white/50 dark:hover:text-white"
            >
              {showPassword ? (
                <EyeOff className="h-4.5 w-4.5" />
              ) : (
                <Eye className="h-4.5 w-4.5" />
              )}
            </button>
          </div>
        </div>

        {/* Confirm Password */}
        <div>
          <label
            htmlFor="register-confirm-password"
            className="mb-1.5 block text-sm font-medium text-dark-navy dark:text-cream/90"
          >
            Confirm Password
          </label>
          <div className="relative">
            <input
              id="register-confirm-password"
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

        {/* Create Account Button */}
        <button
          type="submit"
          disabled={submitting}
          className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-primary-blue px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-primary-blue/30 transition-all hover:bg-deep-blue active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-65"
        >
          {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
          <span>{submitting ? "Creating Account..." : "Create Account"}</span>
        </button>
      </form>

      {/* Divider */}
      <div className="my-4 flex items-center gap-3">
        <div className="h-px flex-1 bg-dark-navy/10 dark:bg-white/10" />
        <span className="text-xs font-medium tracking-wider text-dark-navy/45 uppercase dark:text-white/45">
          or sign up with
        </span>
        <div className="h-px flex-1 bg-dark-navy/10 dark:bg-white/10" />
      </div>

      {/* Google Sign-Up */}
      <div className="flex justify-center">
        <GoogleLogin
          onSuccess={handleGoogleSuccess}
          onError={handleGoogleError}
          theme="outline"
          size="large"
          shape="pill"
          text="signup_with"
          width="320"
        />
      </div>

      {/* Switch to Login */}
      <p className="mt-4 text-center text-sm text-dark-navy/65 dark:text-cream/70">
        Already have an account?{" "}
        <Link
          to="/login"
          className="font-semibold text-primary-blue transition-colors hover:text-deep-blue dark:text-cream dark:hover:text-white"
        >
          Sign in
        </Link>
      </p>
    </AuthLayout>
  );
}
