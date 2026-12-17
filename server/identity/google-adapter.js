import { ForbiddenError } from "@/server/domain/errors.js";
import { IdentityProvider } from "./identity-provider.js";

export class GoogleAdapter extends IdentityProvider {
  identify(profile) {
    if (!profile.email || profile.email_verified !== true) {
      throw new ForbiddenError(
        "το email του λογαριασμού Google δεν είναι επιβεβαιωμένο"
      );
    }
    return {
      provider: "google",
      subject: profile.sub,
      email: profile.email,
      name: profile.name || profile.email.split("@")[0],
    };
  }
}
