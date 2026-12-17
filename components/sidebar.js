"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { branchInfo } from "@/lib/branches.js";

export default function Sidebar({ branches, signedIn }) {
  const pathname = usePathname();
  const links = [
    { href: "/", label: "Αρχική", color: "bg-ink" },
    ...branches.map((name) => ({
      href: `/branches/${name}`,
      label: branchInfo(name).label,
      color: branchInfo(name).solid,
    })),
    ...(signedIn
      ? [{ href: "/posts/new", label: "Νέο post", color: null }]
      : []),
  ];

  return (
    <nav
      aria-label="Ενότητες"
      className="border-b border-line bg-white md:w-56 md:shrink-0 md:border-r md:border-b-0"
    >
      <ul className="flex overflow-x-auto p-2 md:sticky md:top-0 md:flex-col md:gap-1 md:px-4 md:py-10">
        {links.map(({ href, label, color }) => {
          const active = pathname === href;
          return (
            <li key={href} className="shrink-0">
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-11 items-center gap-3 rounded-md px-3 whitespace-nowrap ${
                  active
                    ? "bg-paper font-bold text-black"
                    : "text-gray-600 hover:bg-paper hover:text-black"
                }`}
              >
                {color ? (
                  <span
                    aria-hidden="true"
                    className={`h-5 w-1.5 rounded-full ${color}`}
                  />
                ) : (
                  <span
                    aria-hidden="true"
                    className="w-1.5 text-center text-xl leading-none"
                  >
                    +
                  </span>
                )}
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
