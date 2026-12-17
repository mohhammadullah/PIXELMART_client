import { PressableLink } from "@/components/motion/pressable-link";

const foundations = [
  {
    number: "01",
    title: "Type with a point of view",
    text: "An editorial serif for headlines, a quiet sans for reading, and a scale that holds at every width.",
  },
  {
    number: "02",
    title: "A palette that means something",
    text: "Warm paper, deep ink, violet for action, mint for confirmation. Each colour has one job.",
  },
  {
    number: "03",
    title: "Components, not decoration",
    text: "Buttons, fields, cards and badges built as accessible foundations with visible focus and real states.",
  },
  {
    number: "04",
    title: "Layout that travels",
    text: "One shell from 360px to 1920px, with gutters that grow and navigation that never traps a thumb.",
  },
];

export default function HomePage() {
  return (
    <>
      <section className="page-shell grid gap-10 py-16 md:grid-cols-[1.2fr_0.8fr] md:items-center md:py-24">
        <div className="reveal">
          <p className="eyebrow">Phase one: foundation</p>
          <h1 className="mt-5 text-display font-display">
            Digital craft deserves a better shelf.
          </h1>
          <p className="measure mt-6 text-lg text-muted-foreground">
            PixelMart is being built as a curated marketplace for independent makers.
            This release establishes the identity, the design system and the architecture
            that everything else will sit on.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <PressableLink href="/design-system">View the design system</PressableLink>
            <PressableLink
              href="https://github.com/mohhammadullah/PIXELMART_client"
              variant="outline"
            >
              Source repository
            </PressableLink>
          </div>
        </div>

        <div
          aria-hidden="true"
          className="reveal relative hidden aspect-square max-w-md justify-self-end md:grid grid-cols-2 gap-3"
        >
          <div className="rounded-lg border border-line bg-violet-soft" />
          <div className="mt-10 rounded-lg border border-line bg-surface" />
          <div className="-mt-10 rounded-lg border border-line bg-surface" />
          <div className="rounded-lg border border-line bg-mint/20" />
        </div>
      </section>

      <section className="border-t border-line">
        <div className="page-shell py-16 md:py-20">
          <h2 className="text-title">In place today</h2>
          <p className="mt-3 text-sm text-muted-foreground">
            Four foundations, documented and ready to build on.
          </p>
          <dl className="mt-10 grid gap-x-10 gap-y-8 sm:grid-cols-2">
            {foundations.map((item) => (
              <div key={item.number} className="border-t border-line pt-5">
                <dt className="font-display text-xl">
                  <span className="mr-3 font-sans text-sm text-muted-foreground">
                    {item.number}
                  </span>
                  {item.title}
                </dt>
                <dd className="mt-2 max-w-prose text-sm text-muted-foreground">
                  {item.text}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
    </>
  );
}
