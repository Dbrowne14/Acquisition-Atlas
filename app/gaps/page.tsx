import { Suspense } from "react";
import { GapsScreen } from "@/components/screens/Gaps";

export default function Page() {
  return (
    <Suspense>
      <GapsScreen />
    </Suspense>
  );
}
