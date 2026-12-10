import { Suspense } from "react";
import { JoinForm } from "@/components/live/JoinForm";

export default function Page() {
  return (
    <div className="px-4 pb-10">
      <Suspense fallback={null}>
        <JoinForm />
      </Suspense>
    </div>
  );
}
