"use client";

import { useEffect, useState } from "react";

export function QrCode({ value, label }: { value: string; label: string }) {
  const [src, setSrc] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancel = false;
    import("qrcode")
      .then((qr) =>
        qr.toDataURL(value, {
          margin: 1,
          width: 280,
          color: { dark: "#14382e", light: "#fffdf9" },
        }),
      )
      .then((url) => {
        if (!cancel) setSrc(url);
      })
      .catch(() => {
        if (!cancel) setFailed(true);
      });
    return () => {
      cancel = true;
    };
  }, [value]);

  return (
    <div className="rounded-[1.5rem] bg-paper p-4 ring-1 ring-gold/40">
      {src ? (
        // The QR is generated in the browser as a data URL. next/image does not optimize those.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={label} width={280} height={280} className="h-auto w-full" />
      ) : (
        <div className="grid aspect-square place-items-center text-sm text-ink-soft">
          {failed ? "The QR code could not be drawn. Use the link below." : "Preparing the QR code…"}
        </div>
      )}
    </div>
  );
}
