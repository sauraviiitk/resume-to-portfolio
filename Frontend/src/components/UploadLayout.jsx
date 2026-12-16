/** The frame shared by the upload, processing and error states. */
export default function UploadLayout({ children }) {
  return (
    <div className="mx-auto flex min-h-dvh max-w-[1200px] flex-col gap-6 px-4 py-6 md:px-8">
      <header className="text-xl font-semibold tracking-tight">Foliate</header>

      <main className="flex flex-1 items-center">
        <section className="bg-panel relative w-full overflow-hidden rounded-panel p-4 pt-10 sm:p-8 lg:p-12">
          <Waves />
          <div className="relative grid items-center gap-8 lg:grid-cols-12 lg:gap-12">
            <div className="flex flex-col gap-4 px-2 sm:px-0 lg:col-span-5 lg:gap-6">
              <h1 className="text-4xl leading-[1.1] sm:text-5xl xl:text-[56px]">
                Your resume, as a website.
              </h1>
              <p className="max-w-prose text-lg text-pretty">
                Upload a PDF. We read it, organise it and build the page. Anything that isn’t in
                your resume stays out.
              </p>
            </div>
            <div className="flex min-h-[440px] min-w-0 flex-col rounded-card border border-line bg-surface p-5 shadow-float sm:p-8 lg:col-span-7">
              {children}
            </div>
          </div>
        </section>
      </main>

      <footer className="text-center">We don’t keep a copy of your file.</footer>
    </div>
  );
}

function Waves() {
  return (
    <div aria-hidden="true">
      <div className="absolute -top-24 -left-24 size-96 rounded-full bg-pink/30 blur-3xl" />
      <svg
        className="absolute inset-0 size-full opacity-40"
        viewBox="0 0 1200 600"
        fill="none"
        strokeWidth="1.5"
        preserveAspectRatio="none"
      >
        <path d="M-40 420C220 300 480 520 780 360 980 250 1100 320 1260 220" stroke="#F4A6C1" />
        <path d="M-40 460C240 340 500 560 800 400 1000 290 1120 360 1260 260" stroke="#D9A7E8" />
        <path d="M-40 500C260 380 520 600 820 440 1020 330 1140 400 1260 300" stroke="#F4A6C1" />
      </svg>
    </div>
  );
}
