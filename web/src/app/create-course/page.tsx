import { redirect } from "next/navigation";

export default function CreateCourseRedirectPage() {
  redirect("/courses/create");
}
