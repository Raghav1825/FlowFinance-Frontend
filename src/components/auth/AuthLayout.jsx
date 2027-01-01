import ffMainLogo from "../../assets/ff_main.png";

export default function AuthLayout({
  title,
  subtitle,
  children,
  footerText = "By continuing, you agree to our Terms of Service and Privacy Policy",
}) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-cream via-[#f7e9e1] to-cream px-4 py-5 transition-colors duration-200 dark:from-dark-navy dark:via-deep-blue/60 dark:to-dark-navy">
      <div className="w-full max-w-md rounded-3xl border border-dark-navy/5 bg-white px-7 py-6 shadow-xl shadow-dark-navy/10 sm:px-9 sm:py-7 dark:border-white/10 dark:bg-deep-blue/45 dark:shadow-black/30">
        {/* Brand Logo */}
        <div className="mb-1 flex justify-center">
          <img
            src={ffMainLogo}
            alt="FlowFinance logo"
            className="h-24 w-auto object-contain sm:h-28"
          />
        </div>

        {/* Heading */}
        <div className="mb-5 text-center">
          <h1 className="text-2xl font-bold tracking-tight text-dark-navy sm:text-3xl dark:text-white">
            {title}
          </h1>
          {subtitle && (
            <p className="mt-1 text-sm text-dark-navy/60 dark:text-cream/70">
              {subtitle}
            </p>
          )}
        </div>

        {children}
      </div>

      {footerText && (
        <p className="mt-3 max-w-md text-center text-xs text-dark-navy/55 dark:text-cream/55">
          {footerText}
        </p>
      )}
    </div>
  );
}
