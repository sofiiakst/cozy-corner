const COLORS = ["bg-hobby", "bg-study", "bg-team", "bg-ink"];
const SIZES = {
  sm: "size-8 text-sm",
  md: "size-10 text-base",
  lg: "size-20 text-3xl",
};

export default function Avatar({ id, name, size = "md" }) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => [...word][0].toLocaleUpperCase("el"))
    .join("");
  const hash = [...String(id)].reduce(
    (sum, char) => (sum * 31 + char.charCodeAt(0)) >>> 0,
    7
  );
  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-bold text-white ${COLORS[hash % COLORS.length]} ${SIZES[size]}`}
    >
      {initials}
    </span>
  );
}
