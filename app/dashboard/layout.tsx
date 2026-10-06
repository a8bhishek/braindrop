import Header from "@/components/dashboard/Header";
import Sidebar from "@/components/dashboard/Sidebar";

export default function Dashboard({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <div className="flex flex-1 flex-col min-h-screen">
        <Header />
        <div className="flex-1 p-6">{children}</div>
      </div>
    </div>
  );
}
