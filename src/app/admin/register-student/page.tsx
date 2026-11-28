import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import StudentRegisterForm from "../students/register/StudentRegisterForm";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function AdminRegisterStudentPage() {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }
  if (session.account.role !== "admin") {
    redirect("/dashboard");
  }

  return <StudentRegisterForm />;
}
