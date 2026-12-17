import { signInAction } from "@/lib/actions";
import { secondaryButton } from "@/lib/styles.js";

const PROVIDERS = {
  google: {
    label: "Συνέχεια με Google",
    logo: "https://authjs.dev/img/providers/google.svg",
  },
  github: {
    label: "Συνέχεια με GitHub",
    logo: "https://authjs.dev/img/providers/github.svg",
  },
};

export default function SignInButton({ provider }) {
  const { label, logo } = PROVIDERS[provider];
  return (
    <form action={signInAction.bind(null, provider)}>
      <button
        type="submit"
        className={`${secondaryButton} w-full cursor-pointer gap-3`}
      >
        <img src={logo} alt="" height="24" width="24" />
        {label}
      </button>
    </form>
  );
}
