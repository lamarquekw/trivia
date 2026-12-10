import { Suspense } from "react";
import { PlayerGame } from "@/components/live/PlayerGame";

export default function Page({ params }: PageProps<"/play/[pin]">) {
  return (
    <Suspense fallback={null}>
      {params.then(({ pin }) => (
        <PlayerGame pin={pin} />
      ))}
    </Suspense>
  );
}
