import { Suspense } from "react";
import { SimulatorScreen } from "@/components/screens/Simulator";

export default function Page() {
  return (
    <Suspense>
      <SimulatorScreen />
    </Suspense>
  );
}
