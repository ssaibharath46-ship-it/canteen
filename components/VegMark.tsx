export default function VegMark({ v }: { v?: boolean | null }) {
  if (v === null || v === undefined) return null;
  return <span className={`vm ${v ? "veg" : "nonveg"}`} title={v ? "Vegetarian" : "Non-vegetarian"} aria-label={v ? "Vegetarian" : "Non-vegetarian"}><i /></span>;
}
