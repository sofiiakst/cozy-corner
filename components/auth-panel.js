import Link from "next/link";
import AppShell from "./app-shell.js";
import SignInButton from "./signin-button.js";

export default function AuthPanel({ title, error, other, children }) {
  return (
    <AppShell>
      <div className="max-w-md">
        <h1 className="mb-8 text-4xl font-extrabold tracking-tight">{title}</h1>
        {error && (
          <p role="alert" className="mb-6 font-semibold text-danger">
            {error}
          </p>
        )}
        <div className="grid gap-3">
          <SignInButton provider="google" />
          <SignInButton provider="github" />
        </div>
        <p className="my-6 text-center text-muted">ή με email</p>
        {children}
        <p className="mt-6">
          {other.text}{" "}
          <Link
            href={other.href}
            className="font-semibold text-study underline"
          >
            {other.label}
          </Link>
        </p>
      </div>
    </AppShell>
  );
}
