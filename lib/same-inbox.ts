// Which email addresses are really the same person, and which are throwaway ones (plan step 4.2).
//
// Security notes (for review):
// - One Gmail inbox has endless spellings: dots are ignored, googlemail.com is gmail.com, and anything after a "+"
//   is a label. Most services do the "+" part. We count all of them as one inbox, for free checks and for the
//   limit on sign-in emails. Nobody is refused for it, and emails still go to the address as typed.
// - The throwaway list is a pinned npm package, checked on our server, so no address is sent to anyone.
//   It's never complete: new services appear daily. Update the package now and then.
// - Private-relay addresses (Apple, Firefox, DuckDuckGo) are not throwaway and must keep working. Tested.
import { isDisposableEmail } from "disposable-email-domains-js";

/** The one spelling we count an inbox under. Only for counting: never send an email to it. */
export function inboxOf(email: string): string {
  const at = email.lastIndexOf("@");
  let name = email.slice(0, at).toLowerCase();
  let domain = email.slice(at + 1).toLowerCase();
  name = name.split("+")[0] || name;
  if (domain === "googlemail.com") domain = "gmail.com";
  if (domain === "gmail.com") name = name.replaceAll(".", "") || name;
  return `${name}@${domain}`;
}

export const isThrowaway = (email: string): boolean => isDisposableEmail(email);
