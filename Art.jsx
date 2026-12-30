import React from "react";
export default function Art() {
  return (
    <svg viewBox="0 0 570 460" aria-hidden="true" className="art">
      <defs>
        <pattern id="dots" width="17" height="17" patternUnits="userSpaceOnUse">
          <circle cx="5" cy="5" r="1.15" fill="#8475db" opacity=".32" />
        </pattern>
        <linearGradient id="side">
          <stop stopColor="#362094" />
          <stop offset=".46" stopColor="#6144ef" />
          <stop offset=".52" stopColor="#3821ae" />
          <stop offset="1" stopColor="#231471" />
        </linearGradient>
        <linearGradient id="top" x2="1" y2=".7">
          <stop stopColor="#ad9aff" />
          <stop offset=".5" stopColor="#795afa" />
          <stop offset="1" stopColor="#4932d3" />
        </linearGradient>
        <linearGradient id="glass" x2=".7" y2="1">
          <stop stopColor="white" />
          <stop offset="1" stopColor="#baaaff" />
        </linearGradient>
        <filter id="blur" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="15" />
        </filter>
        <path
          id="tile"
          d="M-155 -10L-20 -82Q0 -92 20 -82L155 -10Q175 0 155 10L20 82Q0 92 -20 82L-155 10Q-175 0 -155 -10Z"
        />
        <path
          id="wall"
          d="M-165 0V23Q-165 29 -155 33L-20 105Q0 115 20 105L155 33Q165 28 165 23V0Z"
        />
        <path id="star" d="M0 -48Q5 -6 46 0Q5 6 0 48Q-5 6 -46 0Q-5 -6 0 -48" />
      </defs>
      <rect x="15" y="15" width="540" height="430" fill="url(#dots)" />
      <g transform="translate(280 222)">
        <ellipse
          cy="145"
          rx="152"
          ry="40"
          fill="#7051de"
          opacity=".32"
          filter="url(#blur)"
        />
        {[100, 32, -55].map((y, i) => (
          <g key={y} transform={"translate(0 " + y + ")"}>
            <use href="#wall" fill={i === 1 ? "#ab97ff" : "url(#side)"} />
            <use
              href="#tile"
              fill={i === 1 ? "url(#glass)" : "url(#top)"}
              stroke="#e1d9ff"
              strokeWidth="2"
            />
            <use
              href="#tile"
              fill="none"
              stroke="white"
              opacity=".5"
              transform="scale(.91)"
            />
            {[0, 1, 2].map((n) => (
              <circle
                key={n}
                cx={116 + n * 10}
                cy={43 - n * 5.4}
                r="2.8"
                fill="#caff87"
              />
            ))}
            {i === 2 ? (
              <g fill="white" transform="matrix(1 .52 -1 .52 0 0)">
                <use href="#star" transform="scale(1.15)" />
                <use href="#star" transform="translate(30 -32) scale(.42)" />
              </g>
            ) : (
              <use
                href="#tile"
                transform="scale(.68)"
                fill="#4b24c2"
                filter="url(#blur)"
              />
            )}
          </g>
        ))}
        <g fill="none" stroke="#7359e9" strokeWidth="1.4">
          <path
            d="M-160 -58C-355 3 -252 207 115 64S224 -146 116 -120"
            strokeDasharray="5 6"
          />
          <path d="M-232 -5C-282 91 -121 161 149 47" />
        </g>
        {[
          [-224, 55],
          [198, 21],
          [94, -118],
        ].map(([x, y]) => (
          <circle key={x} cx={x} cy={y} r="6" fill="#663bfa" />
        ))}
        {[
          [-192, -101, -12, "</>"],
          [187, -112, 12, "AI"],
          [190, 119, -9, "{ }"],
        ].map(([x, y, r, t], i) => (
          <g
            key={t}
            transform={"translate(" + x + " " + y + ") rotate(" + r + ")"}
          >
            <rect
              x="-39"
              y="-26"
              width="78"
              height="60"
              rx="16"
              fill={i === 1 ? "#83af39" : "#cebefb"}
            />
            <rect
              x="-39"
              y="-31"
              width="78"
              height="60"
              rx="16"
              fill={i === 1 ? "#ceff80" : "white"}
              stroke={i === 1 ? "#b0ed60" : "#e7e1ff"}
            />
            <text
              y="9"
              textAnchor="middle"
              fontSize="27"
              fontWeight="800"
              fill="#221946"
            >
              {t}
            </text>
          </g>
        ))}
        <use
          href="#star"
          fill="#7857fa"
          transform="translate(-164 140) scale(.4)"
        />
        <use
          href="#star"
          fill="#7955ff"
          transform="translate(-66 -166) scale(.32)"
        />
      </g>
    </svg>
  );
}
