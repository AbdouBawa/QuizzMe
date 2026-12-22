import { NAME_KEY } from "@/features/duel/online/guest-storage";
import { OnlineDuelPage } from "@/features/duel/online/online-duel-page";
import { renderGerman } from "./dom-helpers";
import { CODE, pass } from "./fake-duel-client";

/** Opens the invite link as a guest this browser already knows. */
export async function openLink() {
  localStorage.setItem(NAME_KEY, "Ada");
  const page = renderGerman(<OnlineDuelPage inviteCode={CODE} />);
  await pass(0);
  return page;
}
