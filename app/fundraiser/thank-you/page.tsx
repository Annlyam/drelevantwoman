export const metadata = { title: "Thank you" };

export default function ThankYou() {
  return (
    <main className="mx-auto max-w-xl px-4 py-24 text-center">
      <h1 className="text-4xl font-extrabold text-[#f9f871]!">Thank you</h1>
      <p className="mt-4 text-white/80">Your support helps women lead, think boldly and stand on their own.</p>
      <a href="/fundraiser" className="fr-btn mt-8 inline-block">Back to the fundraiser</a>
    </main>
  );
}
