import { PROGRAM } from "@/lib/fundraiser/config";
import { stripe } from "@/lib/fundraiser/stripe";

export const metadata = { title: "Thank you" };

// Some payment methods come back here even when the payment failed, so ask Stripe first.
async function outcome(id: string | undefined): Promise<"done" | "incomplete" | "unknown"> {
  if (!id) return "unknown";
  try {
    const session = await stripe().checkout.sessions.retrieve(id);
    if (session.metadata?.program !== PROGRAM) return "unknown";
    return session.status === "complete" ? "done" : "incomplete";
  } catch (err) {
    console.error("[fundraiser thank-you]", err);
    return "unknown";
  }
}

export default async function ThankYou({ searchParams }: { searchParams: Promise<{ session_id?: string }> }) {
  const result = await outcome((await searchParams).session_id);
  const [title, text] =
    result === "done"
      ? ["Thank you", "Your support helps women lead, think boldly and stand on their own."]
      : result === "incomplete"
        ? ["Payment not completed", "Your gift did not go through. You are welcome to try again."]
        : ["We could not confirm your payment", "If you were charged, your gift has reached us. Otherwise please try again."];
  return (
    <main className="mx-auto max-w-xl px-4 py-24 text-center">
      <h1 className="text-4xl font-extrabold text-[#f9f871]!">{title}</h1>
      <p className="mt-4 text-white/80">{text}</p>
      <a href="/fundraiser" className="fr-btn mt-8 inline-block">Back to the fundraiser</a>
    </main>
  );
}
