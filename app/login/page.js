import { passwordSignInAction } from "@/lib/actions";
import AuthForm from "@/components/auth-form.js";
import AuthPanel from "@/components/auth-panel.js";
import { loginErrorMessage } from "@/lib/login-errors.js";

export const metadata = { title: "Σύνδεση" };

export default async function LoginPage({ searchParams }) {
  const { error } = await searchParams;
  return (
    <AuthPanel
      title="Σύνδεση"
      error={error && loginErrorMessage(error)}
      other={{
        text: "Δεν έχεις λογαριασμό;",
        label: "Κάνε εγγραφή",
        href: "/signup",
      }}
    >
      <AuthForm
        action={passwordSignInAction}
        submitLabel="Σύνδεση"
        fields={[
          {
            name: "email",
            label: "Email",
            type: "email",
            autoComplete: "email",
          },
          {
            name: "password",
            label: "Κωδικός",
            type: "password",
            autoComplete: "current-password",
          },
        ]}
      />
    </AuthPanel>
  );
}
