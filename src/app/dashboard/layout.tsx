import { redirect } from "next/navigation";
import { requireTeacher } from "@/lib/teacher";
import { DashboardHeader } from "@/components/app/dashboard-header";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const teacher = await requireTeacher();

  if (!teacher) {
    redirect("/auth");
  }

  return (
    <div className="lux-bg flex flex-1 flex-col">
      <DashboardHeader email={teacher.email || "معلم"} />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">{children}</main>
    </div>
  );
}
