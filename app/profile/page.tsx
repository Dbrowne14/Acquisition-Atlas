import { Suspense } from "react";
import { ProfileScreen } from "@/components/screens/Profile";

export default function Page() {
  return (
    <Suspense>
      <ProfileScreen />
    </Suspense>
  );
}
