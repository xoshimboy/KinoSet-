export function GlitchLoader({ text = "Loading..." }: { text?: string }) {
  return (
    <div className="kino-glitch" data-glitch={text}>
      {text}
    </div>
  );
}

export function OrbLoader({ size = 1 }: { size?: number }) {
  return (
    <div className="kino-orb" style={{ ["--kino-orb-size" as string]: String(size) }}>
      <svg width="100" height="100" viewBox="0 0 100 100" aria-hidden="true">
        <defs>
          <mask id="kino-orb-clip">
            <polygon points="0,0 100,0 100,100 0,100" fill="black" />
            <polygon points="25,25 75,25 50,75" fill="white" />
            <polygon points="50,25 75,75 25,75" fill="white" />
            <polygon points="35,35 65,35 50,65" fill="white" />
            <polygon points="35,35 65,35 50,65" fill="white" />
            <polygon points="35,35 65,35 50,65" fill="white" />
            <polygon points="35,35 65,35 50,65" fill="white" />
          </mask>
        </defs>
      </svg>
      <div className="kino-orb-box" />
    </div>
  );
}

export function FullScreenLoader({
  text = "KinoSet",
  hint,
}: {
  text?: string;
  hint?: string;
}) {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center gap-8 px-6">
      <OrbLoader />
      <GlitchLoader text={text} />
      {hint && <p className="text-center text-sm text-muted-foreground">{hint}</p>}
    </div>
  );
}
