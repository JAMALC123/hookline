// The page frame for the account and sign-in pages: one card on the street.
import { Scene } from "../site";

export default function Frame({ children }: { children: React.ReactNode }) {
  return (
    <Scene>
      <div className="check-card mx-auto max-w-2xl">{children}</div>
    </Scene>
  );
}
