import Link from "next/link";

/** 지도 말고 다른 페이지의 머리. 누르면 지도로 간다. */
export function SiteHeader() {
  return (
    <header className="bg-night px-4 text-white">
      <Link href="/" className="inline-flex min-h-12 items-center text-xl font-extrabold">
        모닥핀
      </Link>
    </header>
  );
}
