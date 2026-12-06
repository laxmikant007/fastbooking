/* eslint-disable @next/next/no-img-element */
import clsx from "clsx";

/** FastBooking horizontal lockup. Use `dark` on dark surfaces (footer, dark panels). */
export function Logo({ dark = false, className }: { dark?: boolean; className?: string }) {
  return (
    <img
      src={dark ? "/brand/horizontal-dark.svg" : "/brand/horizontal-light.svg"}
      alt="FastBooking"
      className={clsx("h-7 w-auto", className)}
    />
  );
}

/** Compact square icon mark. */
export function LogoMark({ className }: { className?: string }) {
  return <img src="/brand/icon-light.svg" alt="FastBooking" className={clsx("h-8 w-8 rounded-lg", className)} />;
}
