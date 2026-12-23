import { PracticeWorkspace } from "@/components/PracticeWorkspace";
import { PROBLEMS } from "@/data/problems";

export default function HomePage() {
  return <PracticeWorkspace problems={PROBLEMS} />;
}
