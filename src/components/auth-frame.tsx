export function AuthFrame({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative min-h-dvh overflow-hidden bg-[#0b0908] text-[#f6efe8]">
      <img
        src="/images/login-bg.jpg"
        alt=""
        className="absolute inset-0 h-full w-full object-cover object-center"
      />
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse at center, rgba(18,12,10,0.28) 0%, rgba(10,8,7,0.72) 58%, rgba(6,5,4,0.9) 100%), linear-gradient(180deg, rgba(12,9,8,0.35) 0%, rgba(12,9,8,0.55) 45%, rgba(8,6,5,0.82) 100%)",
        }}
      />
      <div className="relative z-10 mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-4 py-10 sm:px-6">
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="rounded-[28px] bg-[#070605] px-5 py-4 shadow-[0_0_40px_rgba(232,166,166,0.12)] ring-1 ring-[rgba(232,166,166,0.28)]">
            <img src="/images/apf-logo.png" alt="APF Elite" className="h-28 w-28 object-contain sm:h-32 sm:w-32" />
          </div>
          <p className="mt-5 text-[11px] font-semibold uppercase tracking-[0.28em] text-[#e8cfc4]">
            Active Powerful Female · Spokane Valley
          </p>
        </div>
        <div className="rounded-[28px] border border-[rgba(232,166,166,0.25)] bg-[rgba(12,10,9,0.72)] p-6 shadow-[0_24px_80px_rgba(0,0,0,0.45)] backdrop-blur-xl sm:p-8">
          {children}
        </div>
      </div>
    </div>
  );
}
