/** Remonté à chaque navigation : la page arrive en un bref fondu. */
export default function DashboardTemplate({ children }) {
  return <div className="animate-appear">{children}</div>;
}
