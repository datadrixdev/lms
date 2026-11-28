import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import StudentRegisterForm from "./StudentRegisterForm";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function RegisterStudentPage() {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }
  if (session.account.role !== "admin") {
    redirect("/dashboard");
  }

  return <StudentRegisterForm />;
}
