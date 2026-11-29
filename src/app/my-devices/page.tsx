import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getUserDevices } from "@/lib/db";
import MyDevicesClient from "./MyDevicesClient";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function MyDevicesPage() {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }
  if (session.account.must_change_password && session.account.role !== "admin") {
    redirect("/change-password?first_login=1");
  }
  if (session.needsOnboarding) {
    redirect("/onboarding");
  }

  const { account, student, deviceLocked } = session;
  const devices = getUserDevices(account.id);

  return (
    <MyDevicesClient
      student={student}
      account={account}
      devices={devices}
      deviceLocked={deviceLocked}
    />
  );
}
