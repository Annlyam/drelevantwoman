import Image from "next/image";
import DonateForm from "./DonateForm";
import { donationSettings } from "@/lib/fundraiser/config";

export const dynamic = "force-dynamic";

// The facts on this page come from the main website. Keep them accurate: donors rely on them.
const FIGURES = [
  ["855+", "women empowered"],
  ["1,300+", "community members"],
  ["2+", "years of work"],
];

const DONE = [
  [
    "The Relevant Woman Academy",
    "A virtual programme with certification and training led by professionals and industry experts, covering self-leadership, purpose, career excellence and public speaking.",
  ],
  [
    "Her Money, Her Power",
    "An interactive session on financial literacy and what financial independence means for women.",
  ],
  [
    "Fireside chat: Functioning From Wholeness",
    "Women building impactful brands shared their stories and practical insight on living authentically and thriving.",
  ],
  [
    "International Women's Day 2026",
    "We spotlighted bold women who are building brands, breaking barriers and creating impact.",
  ],
];

// What the facilitators teach in the Academy.
const PLANS = [
  ["Leadership", "Facilitators teach women to lead themselves first, then to develop and lead others."],
  ["Intelligence", "They guide women to clarify their purpose, grow transferable skills and speak with confidence."],
  ["Independence", "They build career excellence and a wealthy mindset, so women can make their own choices."],
];

const heading = "text-2xl font-extrabold sm:text-3xl";

export default async function Home({ searchParams }: { searchParams: Promise<{ i?: string }> }) {
  const { i } = await searchParams;
  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-16 px-4 py-10">
      <header className="text-center">
        <Image src="/assets/images/logo/rellogo.png" alt="The Relevant Woman" width={160} height={80} className="mx-auto h-auto w-40" priority />
        <h1 className="mt-8 text-3xl font-extrabold sm:text-5xl">
          Empower women to <span className="text-[#f9f871]">lead</span>
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-lg text-white/85">
          Help us pay the facilitators who train young women in leadership, intelligence and independence.
        </p>
      </header>

      <section>
        <h2 className={heading}>Who we are</h2>
        <p className="mt-4 text-white/85">
          The Relevant Woman is a community dedicated to empowering young women through mentorship, leadership
          development and professional growth. We provide a supportive network where ambitious women can connect, learn
          and thrive, build meaningful careers and make a lasting impact in their communities and beyond.
        </p>
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          <div className="fr-card">
            <h3 className="font-bold text-[#f9f871]!">Our vision</h3>
            <p className="mt-2 text-white/85">
              A community of resilient young women, inspired by greatness, actively shaping and influencing culture
              across various spheres of society.
            </p>
          </div>
          <div className="fr-card">
            <h3 className="font-bold text-[#f9f871]!">Our mission</h3>
            <p className="mt-2 text-white/85">
              To train young women to aim for more, help them discover their unlimited potential and pursue their dreams
              without fear.
            </p>
          </div>
        </div>
        <p className="mt-4 text-center text-sm text-white/60">
          Our values: Leadership · Faith · Purpose · Integrity · Excellence
        </p>
      </section>

      <section>
        <h2 className={heading}>What we have done so far</h2>
        <dl className="mt-6 grid grid-cols-3 gap-3 text-center">
          {FIGURES.map(([value, label]) => (
            <div key={label} className="fr-card flex flex-col-reverse">
              <dt className="text-sm text-white/70">{label}</dt>
              <dd className="text-2xl font-extrabold text-[#f9f871] sm:text-3xl">{value}</dd>
            </div>
          ))}
        </dl>
        <ul className="mt-6 flex flex-col gap-4">
          {DONE.map(([title, text]) => (
            <li key={title} className="border-l-4 border-[#fc98ac] pl-4">
              <h3 className="text-lg font-bold">{title}</h3>
              <p className="mt-1 text-white/80">{text}</p>
            </li>
          ))}
        </ul>
      </section>

      <figure className="fr-card flex flex-col items-center gap-6 sm:flex-row">
        <Image
          src="/assets/images/team/iveren_ann_lyam_founder_the_relevant_woman.jpg"
          alt="Iveren Ann Lyam, founder of The Relevant Woman"
          width={200}
          height={300}
          className="w-40 rounded-xl"
        />
        <div>
          <blockquote className="text-lg text-white/90">
            &ldquo;Every young woman has within her the power to transform not just her own life, but the world around
            her. We don&apos;t just believe in your potential, we&apos;re committed to helping you unlock it.&rdquo;
          </blockquote>
          <figcaption className="mt-3 text-sm text-[#fc98ac]">Iveren Ann Lyam, Founder</figcaption>
        </div>
      </figure>

      <section>
        <h2 className={heading}>Why we are raising funds</h2>
        <p className="mt-4 text-white/85">
          We are raising money to pay the facilitators of The Relevant Woman Academy, the professionals and industry
          experts who train the women in our programme. Your gift helps keep them teaching.
        </p>
        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          {PLANS.map(([title, text]) => (
            <div key={title} className="fr-card">
              <h3 className="font-bold text-[#fc98ac]!">{title}</h3>
              <p className="mt-2 text-sm text-white/80">{text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-[#f9f871]/40 bg-[#f9f871]/10 p-6">
        <h2 className="text-xl font-extrabold">Where your money goes</h2>
        <p className="mt-3 text-white/90">
          Your gift will be used charitably, to pay the facilitators who teach in The Relevant Woman Academy. Gifts are made by bank transfer: fill in your details and we will email you
          an invoice with our bank details. We will never ask for your card number, PIN or password.
        </p>
        <p className="mt-3 text-sm text-white/70">
          Have a question about how funds are used? Write to{" "}
          <a href="mailto:drelevantwoman@gmail.com" className="underline">drelevantwoman@gmail.com</a>.
        </p>
      </section>

      <section className="text-center">
        <h2 className={heading}>Stand with her</h2>
        <p className="mx-auto mt-3 max-w-xl text-white/85">
          Somewhere a young woman is waiting for the training and the confidence to begin. You can help put a facilitator
          in front of her.
        </p>
        <DonateForm
          {...donationSettings()}
          invitation={i ?? ""}
        />
      </section>
    </main>
  );
}
