export default function BrandIcon({
  className = "w-5 h-5",
}: {
  className?: string;
}) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M12 2.5C8.2 7.8 5 11.2 5 15c0 3.8 3.1 6.5 7 6.5s7-2.7 7-6.5c0-2.8-2.2-5-5-5-2.5 0-4 1.8-4 4 0 2 1.5 3.2 3.2 2.8 1.3-.3 2-1.6 1.6-2.8" />
      <path d="M13.8 5.2c1.8 2.4 3.4 4.7 4.4 7" />
    </svg>
  );
}
