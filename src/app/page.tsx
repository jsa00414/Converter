import { Converter } from "@/components/Converter";
import { FORMATS, categoryLabel, type FormatCategory } from "@/lib/formats";

const CATEGORIES: FormatCategory[] = ["image", "audio", "video", "document"];

export default function Home() {
  return (
    <>
      <header className="absolute inset-x-0 top-0 z-20 flex items-center justify-between px-5 py-5 sm:px-8">
        <a
          href="#top"
          className="font-[family-name:var(--font-display)] text-lg font-extrabold tracking-tight text-[var(--paper-bright)]"
        >
          Shift
        </a>
        <nav className="flex items-center gap-6 text-sm text-[rgba(242,247,243,0.7)]">
          <a href="#formats" className="transition hover:text-[var(--lime)]">
            Formats
          </a>
          <a href="#how" className="transition hover:text-[var(--lime)]">
            How it works
          </a>
        </nav>
      </header>

      <main id="top" className="flex flex-1 flex-col">
        <section className="relative min-h-[100svh] overflow-hidden text-[var(--paper-bright)]">
          <div className="hero-visual" aria-hidden />
          <div className="atmosphere" aria-hidden />
          <div className="grid-wash" aria-hidden />

          <div className="relative z-10 mx-auto flex min-h-[100svh] w-full max-w-5xl flex-col justify-center px-5 pb-16 pt-24 sm:px-8">
            <p className="animate-rise font-[family-name:var(--font-display)] text-[clamp(3.5rem,12vw,8.5rem)] font-extrabold leading-[0.9] tracking-[-0.04em]">
              Shift
            </p>
            <h1 className="animate-rise-delay mt-5 max-w-xl text-2xl font-semibold leading-snug tracking-tight text-[var(--paper-bright)] sm:text-3xl">
              Any file. Any format.
            </h1>
            <p className="animate-rise-delay mt-3 max-w-lg text-base leading-relaxed text-[rgba(242,247,243,0.72)] sm:text-lg">
              Drop a file, choose where it should go, download the result — fast local conversion for images, audio, and video.
            </p>

            <div className="animate-rise-delay-2 mt-10">
              <Converter />
            </div>
          </div>
        </section>

        <section
          id="formats"
          className="relative border-t border-[var(--line)] bg-[var(--paper-bright)] px-5 py-20 sm:px-8"
        >
          <div className="mx-auto max-w-5xl">
            <h2 className="font-[family-name:var(--font-display)] text-4xl font-extrabold tracking-tight text-[var(--ink)] sm:text-5xl">
              Formats that move
            </h2>
            <p className="mt-3 max-w-xl text-[var(--ink-soft)]">
              One toolkit for the formats you use every day — no account, no cloud lock-in for this demo.
            </p>

            <div className="mt-12 grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
              {CATEGORIES.map((cat) => {
                const items = FORMATS.filter((f) => f.category === cat);
                return (
                  <div key={cat}>
                    <h3 className="text-xs font-bold uppercase tracking-[0.18em] text-[var(--moss)]">
                      {categoryLabel(cat)}
                    </h3>
                    <ul className="mt-4 flex flex-wrap gap-2">
                      {items.map((f) => (
                        <li
                          key={f.id}
                          className="bg-[var(--paper)] px-2.5 py-1 text-sm font-semibold text-[var(--ink)]"
                        >
                          {f.label}
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        <section
          id="how"
          className="relative overflow-hidden bg-[var(--moss-deep)] px-5 py-20 text-[var(--paper-bright)] sm:px-8"
        >
          <div className="atmosphere opacity-40" aria-hidden />
          <div className="relative z-10 mx-auto max-w-5xl">
            <h2 className="font-[family-name:var(--font-display)] text-4xl font-extrabold tracking-tight sm:text-5xl">
              Three steps
            </h2>
            <p className="mt-3 max-w-lg text-[rgba(242,247,243,0.7)]">
              Built like CloudConvert — upload, pick a target, get your file back.
            </p>

            <ol className="mt-12 grid gap-8 sm:grid-cols-3">
              {[
                {
                  n: "01",
                  title: "Drop",
                  body: "Drag in images, audio, or video. We detect the source format automatically.",
                },
                {
                  n: "02",
                  title: "Choose",
                  body: "Pick a compatible target from the queue. Convert one file or the whole batch.",
                },
                {
                  n: "03",
                  title: "Download",
                  body: "Conversion runs on the server with Sharp and FFmpeg, then your file is ready.",
                },
              ].map((step) => (
                <li key={step.n} className="border-t border-[rgba(198,241,53,0.35)] pt-5">
                  <span className="font-[family-name:var(--font-display)] text-sm font-bold text-[var(--lime)]">
                    {step.n}
                  </span>
                  <h3 className="mt-2 font-[family-name:var(--font-display)] text-2xl font-bold">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[rgba(242,247,243,0.7)]">
                    {step.body}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </section>
      </main>

      <footer className="border-t border-[var(--line)] bg-[var(--paper)] px-5 py-8 text-sm text-[var(--ink-soft)] sm:px-8">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3">
          <span className="font-[family-name:var(--font-display)] font-bold text-[var(--ink)]">
            Shift
          </span>
          <span>Convert files without the ceremony.</span>
        </div>
      </footer>
    </>
  );
}
