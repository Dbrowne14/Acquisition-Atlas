import { Suspense } from "react";
import { AssessmentScreen } from "@/components/screens/Assessment";

export default function Page() {
  return (
    <Suspense>
      <AssessmentScreen />
    </Suspense>
  );
}
