import { ForbiddenError } from "@/server/domain/errors.js";
import { IdentityProvider } from "./identity-provider.js";

export class GitHubAdapter extends IdentityProvider {
  identify(profile) {
    if (!profile.email) {
      throw new ForbiddenError("ο λογαριασμός GitHub δεν έδωσε email");
    }
    return {
      provider: "github",
      subject: String(profile.id),
      email: profile.email,
      name: profile.name || profile.login,
    };
  }
}
