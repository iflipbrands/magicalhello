import { Suspense } from "react";
import Image from "next/image";
import { connection } from "next/server";
import { productConfig } from "@/lib/config";
import { formatMoney } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { defaultHomepageNotes, type HomepageNote } from "@/lib/homepage-notes";
import { homepageTestimonials } from "@/lib/operations/store";

const kicker = "text-xs font-semibold uppercase tracking-[0.18em]";
const heading = "mt-3 text-4xl text-balance sm:text-5xl";
const body = "text-base leading-7 sm:text-lg sm:leading-8";

const steps: {
  number: string;
  title: string;
  body: string;
  image: string;
  alt: string;
  fit?: string;
}[] = [
  {
    number: "Step 1",
    title: "Give us details",
    body: "Your name, email, and zip code. Then choose Traditional Santa or Black Santa.",
    image: "/images/step-basic-details-v2.jpg",
    alt: "The Basic details page, with the parent's contact information and Traditional Santa and Black Santa to choose from",
    fit: "object-contain bg-[#f6efe6]",
  },
  {
    number: "Step 2",
    title: "Pay and get your code",
    body: "Pay once for the conversation. A private code arrives. Keep that code secret. After payment, the waiting room opens.",
    image: "/images/pay-phone-bow.jpg",
    alt: "A phone showing payment confirmed, $9.99, and the code HELLO-7K2P9, with a velvet bow and ornaments",
  },
  {
    number: "Step 3",
    title: "Choose date & time",
    body: "Wait in line if a Santa is free, or pick a day and time. A parent stays close.",
    image: "/images/schedule-on-laptop.jpg",
    alt: "A laptop showing days in December and a 1:30 PM time chosen",
  },
  {
    number: "Step 4",
    title: "Receive your call",
    body: "Enter your code on a phone, tablet, or computer. Santa joins when you answer. Four minutes, with you right there.",
    image: "/images/dad-daughter-back.jpg",
    alt: "A father and daughter smiling at the back of a phone",
  },
];

export function LandingPage() {
  const price = formatMoney(productConfig.priceCents);

  return (
    <>
      <section className="relative min-h-[48rem] overflow-hidden sm:min-h-[40rem]">
        <Image
          src="/images/family.jpg"
          alt="A parent and child on the sofa, smiling at Santa on a tablet"
          fill
          priority
          sizes="100vw"
          className="object-cover object-[64%_28%] sm:object-[68%_center]"
        />
        <div
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(14,28,41,0.04)_0%,rgba(14,28,41,0)_40%,rgba(14,28,41,0.5)_70%,rgba(14,28,41,0.94)_100%)] sm:bg-[linear-gradient(90deg,#0e1c29_0%,rgba(14,28,41,0.9)_14%,rgba(14,28,41,0.45)_34%,transparent_52%)]"
          aria-hidden
        />
        <div className="relative wrap flex min-h-[48rem] items-end pb-24 pt-36 sm:min-h-[40rem] sm:items-center sm:py-16">
          <div className="max-w-xl text-cream">
            <div className="[text-shadow:0_1px_16px_rgba(0,0,0,0.35)]">
              <p className={`${kicker} text-gold-soft`}>This Christmas</p>
              <h1 className="mt-3 text-balance text-[2.6rem] leading-[1.08] text-cream sm:text-6xl">
                Santa can&apos;t wait to hear from you.
              </h1>
              <p className={`mt-4 max-w-sm ${body} text-cream/85`}>
                You and your child will love talking to our{" "}
                <span className="whitespace-nowrap">AI-powered</span> Santa. He is safe and reliable, and will
                provide a four-minute experience your whole family will love!
              </p>
            </div>
            <div className="mt-7">
              <Button href="/purchase" size="large" className="w-full sm:w-auto">
                Talk to Santa for {price}
              </Button>
            </div>
          </div>
        </div>
      </section>

      <section id="how-it-works" className="pt-20 pb-8 lg:pt-24 lg:pb-10">
        <div className="wrap">
          <p className={`${kicker} text-red`}>How it works</p>
          <h2 className={heading}>Four quiet steps.</h2>
          <ol className="mt-10 grid gap-5 lg:grid-cols-4">
            {steps.map((step) => (
              <li key={step.number} className="flex h-full flex-col overflow-hidden rounded-3xl bg-paper shadow-[0_18px_40px_rgba(44,24,16,0.06)]">
                <div className="relative aspect-[4/3] overflow-hidden">
                  <Image
                    src={step.image}
                    alt={step.alt}
                    fill
                    sizes="(min-width: 1024px) 280px, 100vw"
                    className={step.fit ?? "object-cover"}
                  />
                </div>
                <div className="flex flex-1 flex-col px-5 py-5 sm:px-6 sm:py-6">
                  <p className={`${kicker} text-red`}>{step.number}</p>
                  <h3 className="mt-3 text-xl leading-tight xl:text-2xl">{step.title}</h3>
                  <p className="mt-3 text-base leading-7 text-ink-soft">{step.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section id="experience" className="pt-8 pb-8 lg:pt-10 lg:pb-10">
        <div className="wrap">
          <div className="relative overflow-hidden rounded-3xl">
            <div className="absolute inset-0 overflow-hidden rounded-3xl">
              <Image
                src="/graphics/fireside.jpg"
                alt=""
                fill
                sizes="(min-width: 1024px) 1120px, 100vw"
                className="object-cover object-center"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-black/50 via-black/15 to-transparent" aria-hidden />
            </div>
            <div className="relative grid items-center gap-8 px-6 py-10 sm:px-10 sm:py-12 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-4 lg:px-14 lg:py-14">
              <div className="max-w-lg text-cream">
                <p className={`${kicker} text-gold-soft`}>The conversation</p>
                <h2 className="mt-3 text-4xl text-balance text-cream sm:text-5xl">More than a message.</h2>
                <p className={`mt-4 ${body} text-cream/85`}>
                  Santa listens, answers, and asks one real question. Your child can share a wish, a favorite thing, or
                  something they have been waiting to say.
                </p>
                <div className="mt-7">
                  <p className="font-display text-5xl text-cream [font-weight:560] [text-shadow:0_8px_24px_rgba(0,0,0,0.45)] sm:text-6xl">
                    {price}
                  </p>
                  <p className="mt-2 text-base text-cream [text-shadow:0_2px_12px_rgba(0,0,0,0.45)]">
                    A 4-minute conversation with Santa.
                  </p>
                  <Button href="/purchase" size="large" className="mt-5">
                    Talk to Santa
                  </Button>
                </div>
              </div>
              <div className="relative mx-auto w-[12.5rem] sm:w-[14rem] lg:mx-0 lg:-translate-x-10 lg:justify-self-start">
                <div className="phone-jiggle relative">
                <span className="phone-ring" aria-hidden />
                <span className="phone-ring phone-ring-2" aria-hidden />
                <span className="phone-ring phone-ring-3" aria-hidden />
                <span className="phone-ring phone-ring-4" aria-hidden />
                <span className="phone-ring phone-ring-5" aria-hidden />
                <div className="relative z-10 rounded-[1.8rem] bg-[#1a120c] p-1.5 shadow-[0_24px_50px_rgba(0,0,0,0.35)]">
                  <div className="relative aspect-[9/16] overflow-hidden rounded-[1.4rem] bg-pine-deep">
                    <Image
                      src="/images/santa.jpg"
                      alt="Santa Claus on a phone during the live conversation"
                      fill
                      sizes="224px"
                      className="object-cover object-[center_18%]"
                    />
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-pine-deep via-pine-deep/75 to-transparent px-3 pb-3 pt-12">
                      <p className={`${kicker} text-gold-soft`}>Video Call</p>
                      <p className="mt-1 text-xl text-cream">Santa Claus</p>
                    </div>
                  </div>
                </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <Suspense fallback={<Testimonials notes={defaultHomepageNotes} />}>
        <LiveTestimonials />
      </Suspense>
    </>
  );
}

async function LiveTestimonials() {
  await connection();
  const notes = await homepageTestimonials();
  return <Testimonials notes={notes} />;
}

function Testimonials({ notes }: { notes: HomepageNote[] }) {
  return (
    <section className="pt-6 pb-16 lg:pt-8 lg:pb-20" aria-labelledby="notes-heading">
      <div className="wrap">
        <p className={`${kicker} text-red`}>Testimonials</p>
        <h2 id="notes-heading" className={heading}>
          What people are saying...
        </h2>
        {notes.length === 0 ? (
          <p className="mt-8 text-lg leading-8 text-ink-soft">Family notes will show here.</p>
        ) : (
          <ul className="mt-8 grid gap-6 lg:grid-cols-3">
            {notes.map((note) => (
              <li key={note.id} className="flex flex-col rounded-3xl bg-paper px-6 py-7 shadow-[0_18px_40px_rgba(44,24,16,0.06)] sm:px-7">
                <p className="font-display text-[1.35rem] leading-snug">&ldquo;{note.quote}&rdquo;</p>
                <p className="mt-auto pt-5 text-sm font-semibold">
                  <span className="text-red">{note.name}</span>
                  <span className="mt-1 block text-ink">{note.by}</span>
                </p>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-10 flex justify-center">
          <Button href="/purchase" size="large">
            Talk to Santa
          </Button>
        </div>
      </div>
    </section>
  );
}
