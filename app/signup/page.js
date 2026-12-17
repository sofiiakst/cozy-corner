import AuthForm from "@/components/auth-form.js";
import AuthPanel from "@/components/auth-panel.js";

export const metadata = { title: "Εγγραφή" };

export default function SignupPage() {
  return (
    <AuthPanel
      title="Εγγραφή"
      other={{ text: "Έχεις ήδη λογαριασμό;", label: "Συνδέσου", href: "/login" }}
    >
      <AuthForm
        action="/api/auth/signup"
        submitLabel="Εγγραφή"
        fields={[
          { name: "name", label: "Όνομα", type: "text", autoComplete: "name", maxLength: 100 },
          { name: "email", label: "Email", type: "email", autoComplete: "email" },
          {
            name: "password",
            label: "Κωδικός",
            type: "password",
            autoComplete: "new-password",
            minLength: 8,
            maxLength: 200,
            hint: "Τουλάχιστον 8 χαρακτήρες.",
          },
        ]}
      />
    </AuthPanel>
  );
}
