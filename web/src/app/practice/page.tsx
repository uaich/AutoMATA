import { Suspense } from "react";
import { PracticeRouteClient } from "@/components/PracticeRouteClient";
import { PracticeWorkspace } from "@/components/PracticeWorkspace";
import { PROBLEMS } from "@/data/problems";

export default function PracticePage() {
  return (
    <Suspense fallback={<PracticeWorkspace problems={PROBLEMS} />}>
      <PracticeRouteClient problems={PROBLEMS} />
    </Suspense>
  );
}
