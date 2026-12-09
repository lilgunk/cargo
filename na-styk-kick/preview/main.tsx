import { useRef } from "react";
import { createRoot } from "react-dom/client";
import { NaStykKick, type NaStykKickHandle } from "../../src/components/NaStykKick";

function Preview() {
  const kick = useRef<NaStykKickHandle>(null);
  return (
    <main>
      <NaStykKick ref={kick} autoPlay className="logo" />
      <button type="button" onClick={() => kick.current?.play()}>
        Odtwórz ponownie
      </button>
    </main>
  );
}

createRoot(document.getElementById("root")!).render(<Preview />);
