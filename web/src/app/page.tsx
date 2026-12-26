import { LandingPage } from "@/components/LandingPage";
import { PROBLEMS } from "@/data/problems";

export default function HomePage() {
  return <LandingPage problems={PROBLEMS} />;
}
