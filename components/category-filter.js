import Link from "next/link";
import { branchInfo, categoryLabel, descendants } from "@/lib/branches.js";

export default function CategoryFilter({ branch, category, text }) {
  const options = [
    { path: branch.name, label: "Όλες" },
    ...descendants(branch).map(({ path }) => ({
      path,
      label: categoryLabel(path),
    })),
  ];
  return (
    <nav aria-label="Κατηγορίες">
      <ul className="flex flex-wrap gap-2">
        {options.map(({ path, label }) => {
          const query = new URLSearchParams();
          if (path !== branch.name) query.set("category", path);
          if (text) query.set("q", text);
          const active = path === category;
          return (
            <li key={path}>
              <Link
                href={`/branches/${branch.name}${query.size ? `?${query}` : ""}`}
                aria-current={active ? "true" : undefined}
                className={`flex min-h-11 items-center rounded-md border px-4 font-semibold ${
                  active
                    ? `border-transparent text-white ${branchInfo(branch.name).solid}`
                    : "border-line bg-white hover:border-ink"
                }`}
              >
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
