const widgets = [
  { id: 1, title: "Quick Notes", count: "12 notes", tag: "Writing" },
  {
    id: 2,
    title: "Bookmarks",
    count: "48 links",
    tag: "Vault",
  },
  { id: 3, title: "Canvas", count: "3 boards", tag: "Design" },
];

export default function dashboard() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4">
      {widgets.map((item) => (
        <div
          key={item.id}
          className="aspect-square border border-neutral-400 rounded-xl p-4 bg-neutral-900"
        >
          <h3>{item.title}</h3>
          <p>{item.count}</p>
        </div>
      ))}
    </div>
  );
}
