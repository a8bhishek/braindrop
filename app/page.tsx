import Link from "next/link";

export default function Home() {
  return (
    <div>
      <div>home</div>
      <Link href={"/dashboard"}>dashboard</Link>
      <div className="flex flex-col  min-h-screen gap-5 justify-center items-center">
        <Link className="border px-6 py-2" href={"/login"}>
          login
        </Link>
        <Link className="border px-6 py-2" href={"/signup"}>
          signup
        </Link>
      </div>
    </div>
  );
}
