import { Suspense } from "react";
import { TargetsScreen } from "@/components/screens/Targets";

export default function Page() {
  return (
    <Suspense>
      <TargetsScreen />
    </Suspense>
  );
}
