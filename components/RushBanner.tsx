const hr = (h: number) => `${h % 12 || 12}${h < 12 ? "am" : "pm"}`;

export default function RushBanner({ r }: { r: any }) {
  if (!r?.enough_data) return null;
  const max = Math.max(1, ...r.hours.map((x: any) => Number(x.avg)));
  const label = r.level === "busy" ? "Busy right now" : r.level === "moderate" ? "Moderately busy" : "Quiet right now";
  const tip = r.level === "quiet" ? "Good time to order for a short wait." :
    r.in_peak ? `It usually calms down from about ${hr(r.calm_from)}.` : r.now_hour < r.peak_start ? `Order before ${hr(r.peak_start)} for a quicker pickup.` : "The rush has passed for today.";
  return (
    <div className={`card rush ${r.level}`}>
      <div className="rush-top">
        <div>
          <div className="rush-level"><i className="dot" />{label}</div>
          <div className="mu">Usually busiest <b>{hr(r.peak_start)} to {hr(r.peak_end)}</b>. {tip}{r.active_orders > 0 ? ` ${r.active_orders} order${r.active_orders > 1 ? "s" : ""} in the kitchen now.` : ""}</div>
        </div>
      </div>
      <div className="rush-bars" title={`Based on the last ${r.based_on_days} days`}>
        {r.hours.map((x: any) => (
          <div key={x.hour} className={`rb ${x.hour >= r.peak_start && x.hour < r.peak_end ? "peak" : ""} ${x.hour === r.now_hour ? "now" : ""}`}>
            <i style={{ height: `${Math.max(6, (Number(x.avg) / max) * 100)}%` }} />
            <span>{x.hour % 3 === 0 || x.hour === r.now_hour ? hr(x.hour) : ""}</span>
          </div>))}
      </div>
    </div>
  );
}
