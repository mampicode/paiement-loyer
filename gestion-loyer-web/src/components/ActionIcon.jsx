export default function ActionIcon({ name = "add", size = 18 }) {
  const props = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": true,
  };

  if (name === "payment") {
    return <svg {...props}><rect x="2.5" y="5" width="19" height="14" rx="2.5" /><path d="M2.5 10h19M6.5 15h4" /></svg>;
  }
  if (name === "tenant") {
    return <svg {...props}><circle cx="9" cy="8" r="4" /><path d="M3 21v-2a6 6 0 0 1 12 0v2M19 8v6M16 11h6" /></svg>;
  }
  if (name === "home") {
    return <svg {...props}><path d="M3 21V9l9-6 9 6v12" /><path d="M7 21v-7h10v7M9 10h6" /></svg>;
  }
  if (name === "lot") {
    return <svg {...props}><rect x="3" y="3" width="18" height="18" rx="2" /><path d="M3 9h18M9 3v18M15 3v18" /></svg>;
  }
  if (name === "contract") {
    return <svg {...props}><path d="M14 2H6a2 2 0 0 0-2 2v16h16V8z" /><path d="M14 2v6h6M8 12h8M8 16h5" /></svg>;
  }
  if (name === "complaint") {
    return <svg {...props}><path d="M21 15a4 4 0 0 1-4 4H8l-5 3V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4z" /><path d="M8 9h8M8 13h5" /></svg>;
  }

  return <svg {...props}><circle cx="12" cy="12" r="9" /><path d="M12 8v8M8 12h8" /></svg>;
}
