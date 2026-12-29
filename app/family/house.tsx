// The family's house: one window for each place in the plan. Everyone at home has their light on, curtains drawn if they've
// paused sharing. The lamp by the door lights once everyone knows the safe word. The same facts are in words beside it.
import Link from "next/link";
import { MAX_PEOPLE } from "@/lib/family";

export type Room = { name: string; state: "home" | "curtains" | "invited" };

export default function House({ rooms, lamp, canInvite = false, label }: { rooms: Room[]; lamp: boolean; canInvite?: boolean; label: string }) {
  const places = Array.from({ length: MAX_PEOPLE }, (_, i) => rooms[i] ?? null);
  return (
    <div className="house">
      <svg className="house-roof" viewBox="0 0 480 96" preserveAspectRatio="none" aria-hidden="true" focusable="false">
        <path d="M60 60V8h52v52zM368 60V8h52v52z" className="st-chimney" />
        <path d="M66 8V-6h14V8zM90 8V-6h14V8zM374 8V-6h14V8zM398 8V-6h14V8z" className="st-pot" />
        <path d="M0 96 46 34H434L480 96Z" className="st-roof" />
      </svg>
      <div className="house-wall">
        <ul className="house-rooms" aria-label={label}>
          {places.map((room, i) => (
            <li key={i}>
              {room ? (
                <>
                  <span aria-hidden="true" className={`pane is-${room.state}`} style={{ animationDelay: `${300 + i * 160}ms` }}>
                    {room.state === "home" && <Sill n={i} />}
                    {room.state === "invited" && <Letter />}
                  </span>
                  <span className="pane-name">{room.name}</span>
                  <span className="sr-only">{{ home: ", at home", curtains: ", at home, practice kept private", invited: ", invited" }[room.state]}</span>
                </>
              ) : canInvite ? (
                <Link href="/family/invite" className="pane-add">
                  <span aria-hidden="true" className="pane is-empty"><span className="pane-plus">+</span></span>
                  <span className="pane-name">Invite</span>
                </Link>
              ) : (
                <>
                  <span aria-hidden="true" className="pane is-empty" />
                  <span className="pane-name" aria-hidden="true">&nbsp;</span>
                  <span className="sr-only">Empty</span>
                </>
              )}
            </li>
          ))}
        </ul>
        <svg className="house-ground" viewBox="0 0 440 150" aria-hidden="true" focusable="false">
          <defs>
            <radialGradient id="house-glow">
              <stop stopColor="#ffd3a0" stopOpacity="0.75" />
              <stop offset="1" stopColor="#ffd3a0" stopOpacity="0" />
            </radialGradient>
          </defs>
          <path d="M0 0H440V7H0z" className="st-shade" />
          {/* The bay window, with the cat. */}
          <path d="M22 28 36 14H196L210 28Z" className="st-roof" />
          <rect x="30" y="28" width="172" height="86" className="st-frame" />
          <rect x="37" y="35" width="158" height="72" className="st-lit" />
          <path d="M89.7 35v72M142.300 35v72M37 71h158" className="st-bar" />
          <path d="M104 107c-6-24 3-35 11-41l-2-15 9 8h10l9-8-2 15c8 7 11 20 8 41Z" className="st-cat" />
          <rect x="24" y="114" width="184" height="36" className="st-shade" />
          {/* The door. */}
          <path d="M300 150V46a37 37 0 0 1 74 0V150Z" className="st-frame" />
          <path d="M307 150V52H367V150Z" className="house-door" />
          <path d="M307 46a30 30 0 0 1 60 0Z" className="st-lit" />
          <rect x="327" y="96" width="20" height="5" rx="2" className="st-frame" />
          <circle cx="357" cy="104" r="3.5" className="st-frame" />
          <g className={lamp ? "house-lamp is-on" : "house-lamp"}>
            {lamp && <circle cx="404" cy="50" r="62" fill="url(#house-glow)" />}
            <path d="M390 36h28l-6-10h-16z" className="st-roof" />
            <path d="M393 36h22l-4 28h-14z" className="house-bulb" />
            <path d="M401 64h6v12h-6z" className="st-roof" />
          </g>
          <path d="M288 144H386V150H288z" className="st-frame" />
        </svg>
      </div>
    </div>
  );
}

/** Something on each windowsill, so no two rooms look alike. Things, not people: we don't guess what anyone looks like. */
function Sill({ n }: { n: number }) {
  return (
    <svg viewBox="0 0 60 40" focusable="false">
      {
        [
          <path key="plant" d="M22 40 20 28H40L38 40ZM29 28C28 18 20 17 15 18 17 25 23 28 29 28ZM31 28C31 14 37 9 45 8 45 19 40 27 31 28ZM29 27C27 16 28 8 31 3 35 10 34 20 31 27Z" />,
          <path key="lamp" d="M20 20 25 6H37L42 20ZM29 20H33V35H40V40H22V35H29Z" />,
          <path key="books" d="M12 40V14H19V40ZM20 40V9H28V40ZM29 40V17H35V40ZM37 40 44 12 51 14 45 40Z" />,
          <path key="mug" d="M18 20H40V40H22Q18 40 18 36ZM40 24H45Q49 24 49 29T45 35H40V31H44V28H40ZM23 16C20 11 27 10 24 4H27C30 10 23 11 26 16ZM32 16C29 11 36 10 33 4H36C39 10 32 11 35 16Z" />,
          <path key="flowers" d="M23 40 21 26H39L37 40ZM29 27V15H31V27ZM22 27 18 17 20 16 25 27ZM35 27 40 16 42 17 38 27ZM30 4A6 6 0 1 1 29.9 4ZM18 9A5 5 0 1 1 17.9 9ZM42 9A5 5 0 1 1 41.9 9Z" />,
          <path key="radio" d="M10 18H50V40H10ZM40 18 49 3 51 4 43 18ZM21 23A6 6 0 1 0 21.1 23ZM33 24V27H46V24ZM33 31V34H46V31Z" fillRule="evenodd" />,
        ][n % 6]
      }
    </svg>
  );
}

function Letter() {
  return (
    <svg viewBox="0 0 60 40" focusable="false" className="pane-letter">
      <path d="M12 6H48V34H12Z" />
      <path d="M12 6 30 23 48 6" />
    </svg>
  );
}
