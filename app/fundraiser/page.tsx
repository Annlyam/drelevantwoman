import Image from "next/image";
import DonateForm from "./DonateForm";
import { donationSettings } from "@/lib/fundraiser/config";

export const dynamic = "force-dynamic";

const PILLARS = [
  ["Leadership", "Helping women step forward, decide and bring others with them."],
  ["Intelligence", "Building knowledge, judgement and the confidence to use both."],
  ["Independence", "Equipping women to shape lives and livelihoods on their own terms."],
];

export default async function Home({ searchParams }: { searchParams: Promise<{ i?: string }> }) {
  const { i } = await searchParams;
  const settings = donationSettings();
  return (
    <main className="mx-auto max-w-3xl px-4 py-10 text-center">
      <Image src="/assets/images/logo/rellogo.png" alt="The Relevant Woman" width={160} height={80} className="mx-auto h-auto w-40" priority />
      <h1 className="mt-8 text-3xl font-extrabold sm:text-5xl">
        Empower women to <span className="text-[#f9f871]">lead</span>
      </h1>
      <p className="mx-auto mt-4 max-w-xl text-white/80">
        Join the movement for women&apos;s leadership, intelligence and independence. Your gift helps The Relevant Woman
        reach the next generation.
      </p>
      <div className="mt-8 grid gap-3 sm:grid-cols-3">
        {PILLARS.map(([title, text]) => (
          <div key={title} className="fr-card">
            <h2 className="font-bold text-[#fc98ac]!">{title}</h2>
            <p className="mt-1 text-sm text-white/70">{text}</p>
          </div>
        ))}
      </div>
      <DonateForm
        {...settings}
        invitation={i ?? ""}
        publishableKey={process.env.FUNDRAISER_STRIPE_PUBLISHABLE_KEY ?? ""}
      />
    </main>
  );
}
