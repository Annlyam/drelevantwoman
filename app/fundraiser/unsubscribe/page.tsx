import { redirect } from "next/navigation";
import { addUnsubscribe } from "@/lib/fundraiser/brevo";
import { readInviteToken } from "@/lib/fundraiser/token";

export const metadata = { title: "Unsubscribe", robots: { index: false } };

// A button (not the link itself) unsubscribes, so mail scanners that open links do not.
async function unsubscribe(form: FormData) {
  "use server";
  const email = readInviteToken(String(form.get("i") ?? ""));
  let result = "invalid";
  if (email) {
    try {
      await addUnsubscribe(email);
      result = "done";
    } catch (err) {
      console.error("[fundraiser unsubscribe]", err);
      result = "error";
    }
  }
  redirect(`/fundraiser/unsubscribe?result=${result}`);
}

const MESSAGES: Record<string, string> = {
  done: "You will not receive further invitations from this fundraiser.",
  invalid: "This unsubscribe link is not valid. Reply to the email and we will remove you.",
  error: "We could not unsubscribe you just now. Please try again later, or reply to the email.",
};

export default async function Unsubscribe({ searchParams }: { searchParams: Promise<{ i?: string; result?: string }> }) {
  const { i, result } = await searchParams;
  return (
    <main className="mx-auto max-w-md px-4 py-24 text-center">
      {result ? (
        <p>{MESSAGES[result] ?? MESSAGES.invalid}</p>
      ) : (
        <form action={unsubscribe}>
          <p className="mb-6">Stop receiving emails about this fundraiser?</p>
          <input type="hidden" name="i" value={i ?? ""} />
          <button className="fr-btn">Unsubscribe</button>
        </form>
      )}
    </main>
  );
}
