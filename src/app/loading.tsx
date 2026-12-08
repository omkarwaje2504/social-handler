// Shown instantly while a page's server data loads, so a click never looks like it did nothing.
export default function Loading() {
  return (
    <div className="page-loading" aria-busy="true" aria-label="Loading">
      <div className="sk sk-title" />
      <div className="sk sk-sub" />
      <div className="sk-row">
        <div className="sk sk-tile" /><div className="sk sk-tile" /><div className="sk sk-tile" /><div className="sk sk-tile" />
      </div>
      <div className="sk sk-block" />
    </div>
  );
}
