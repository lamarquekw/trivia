import { Suspense } from "react";
import { HostGame } from "@/components/live/HostGame";

export default function Page({ params }: PageProps<"/host/game/[pin]">) {
  return (
    <Suspense fallback={null}>
      {params.then(({ pin }) => (
        <HostGame pin={pin} />
      ))}
    </Suspense>
  );
}
