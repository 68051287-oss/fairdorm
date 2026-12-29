// Re-mounts on every navigation, so each page gets a short fade-up when it opens.
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="fd-page">{children}</div>;
}
