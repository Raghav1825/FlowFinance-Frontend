import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { GoogleLogin } from "@react-oauth/google";
import toast from "react-hot-toast";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import AuthLayout from "../../components/auth/AuthLayout";
import { useAuth } from "../../context/AuthContext";

const REMEMBER_EMAIL_KEY = "expenseflow-remember-email";

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const fromPath = location.state?.from?.pathname || "/";

  const savedEmail =
    typeof window !== "undefined"
      ? window.localStorage.getItem(REMEMBER_EMAIL_KEY) || ""
      : "";

  const [email, setEmail] = useState(savedEmail);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(Boolean(savedEmail));
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmedEmail = email.trim();

    if (!trimmedEmail || !password) {
      toast.error("Please enter your email and password.");
      return;
    }

    setSubmitting(true);
    try {
      const response = await login({ email: trimmedEmail, password });

      if (rememberMe) {
        window.localStorage.setItem(REMEMBER_EMAIL_KEY, trimmedEmail);
      } else {
        window.localStorage.removeItem(REMEMBER_EMAIL_KEY);
      }

      toast.success(response?.message || "Signed in successfully!");
      navigate(fromPath, { replace: true });
    } catch (error) {
      toast.error(error?.message || "Failed to sign in. Please try again.");

      // If backend says email isn't verified yet (403), route straight to OTP page
      if (error?.statusCode === 403) {
        navigate("/verify-email", { state: { email: trimmedEmail } });
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSuccess = async (credentialResponse) => {
    const idToken = credentialResponse?.credential;
    if (!idToken) {
      toast.error("Google sign-in did not return a valid token.");
      return;
    }

    setSubmitting(true);
    try {
      const response = await login({ authProvider: "google", idToken });
      toast.success(response?.message || "Signed in with Google!");
      navigate(fromPath, { replace: true });
    } catch (error) {
      toast.error(error?.message || "Google sign-in failed. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleError = () => {
    toast.error("Google sign-in was cancelled or failed. Please try again.");
  };

  return (
    <AuthLayout
      title="Welcome Back"
      subtitle="Sign in to manage your finances"
      footerText="By signing in, you agree to our Terms of Service and Privacy Policy"
    >
      <form onSubmit={handleSubmit} className="space-y-3" noValidate>
        {/* Email */}
        <div>
          <label
            htmlFor="login-email"
            className="mb-1.5 block text-sm font-medium text-dark-navy dark:text-cream/90"
          >
            Email
          </label>
          <input
            id="login-email"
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
            htmlFor="login-password"
            className="mb-1.5 block text-sm font-medium text-dark-navy dark:text-cream/90"
          >
            Password
          </label>
          <div className="relative">
            <input
              id="login-password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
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

        {/* Remember Me + Forgot Password */}
        <div className="flex items-center justify-between pt-0.5 text-sm">
          <label className="flex cursor-pointer items-center gap-2 text-dark-navy/70 dark:text-cream/75">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="h-4 w-4 rounded border-dark-navy/25 text-primary-blue accent-primary-blue focus:ring-primary-blue/30"
            />
            <span>Remember me</span>
          </label>

          <Link
            to="/forgot-password"
            className="font-medium text-primary-blue transition-colors hover:text-deep-blue dark:text-cream dark:hover:text-white"
          >
            Forgot password?
          </Link>
        </div>

        {/* Sign In Button */}
        <button
          type="submit"
          disabled={submitting}
          className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-primary-blue px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-primary-blue/30 transition-all hover:bg-deep-blue active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-65"
        >
          {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
          <span>{submitting ? "Signing In..." : "Sign In"}</span>
        </button>
      </form>

      {/* Divider */}
      <div className="my-4 flex items-center gap-3">
        <div className="h-px flex-1 bg-dark-navy/10 dark:bg-white/10" />
        <span className="text-xs font-medium tracking-wider text-dark-navy/45 uppercase dark:text-white/45">
          or continue with
        </span>
        <div className="h-px flex-1 bg-dark-navy/10 dark:bg-white/10" />
      </div>

      {/* Google Sign-In */}
      <div className="flex justify-center">
        <GoogleLogin
          onSuccess={handleGoogleSuccess}
          onError={handleGoogleError}
          theme="outline"
          size="large"
          shape="pill"
          text="continue_with"
          width="320"
        />
      </div>

      {/* Switch to Register */}
      <p className="mt-4 text-center text-sm text-dark-navy/65 dark:text-cream/70">
        Don&apos;t have an account?{" "}
        <Link
          to="/register"
          className="font-semibold text-primary-blue transition-colors hover:text-deep-blue dark:text-cream dark:hover:text-white"
        >
          Sign up
        </Link>
      </p>
    </AuthLayout>
  );
}
