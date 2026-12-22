import { NAME_KEY } from "@/features/duel/online/guest-storage";
import { PartyPage } from "@/features/duel/party/party-page";
import { renderGerman } from "./dom-helpers";
import { CODE, pass } from "./fake-duel-client";

/** Opens the link of a party as a guest this browser already knows. */
export async function openParty() {
  localStorage.setItem(NAME_KEY, "Ada");
  renderGerman(<PartyPage inviteCode={CODE} />);
  await pass(0);
}
