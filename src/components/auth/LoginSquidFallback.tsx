import { useId } from "react";

const ARM_PATHS = [
  "M279 137C219 129 153 145 106 181S34 218 14 205",
  "M279 145C224 147 187 167 157 191S92 232 50 229",
  "M279 151C241 152 200 172 178 198S121 243 93 242",
  "M285 156C249 154 225 180 193 205S135 240 107 233",
  "M285 166C254 174 249 194 222 215S177 240 144 242",
  "M295 163C269 181 263 200 242 219S201 246 173 248",
  "M294 168C275 195 277 206 254 225S215 249 188 251",
  "M302 171C286 198 288 211 270 234S229 263 198 263",
  "M306 169C294 199 297 223 277 246S224 275 183 272",
  "M307 166C305 207 318 228 286 259S210 302 151 291",
];

export default function LoginSquidFallback({ isLogin }: { isLogin: boolean }) {
  const gradientId = useId();
  const position = isLogin
    ? "left-2/5 top-2/3 h-1/2 w-3/5 max-w-4xl -translate-x-1/2 -translate-y-1/2"
    : "inset-0 m-auto h-2/3 w-full max-w-2xl";

  return (
    <svg
      aria-hidden="true"
      data-squid-static=""
      className={`absolute ${position}`}
      viewBox="0 0 560 310"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id={gradientId} x1="20%" y1="95%" x2="85%" y2="10%">
          <stop stopColor="var(--illustration-secondary)" />
          <stop offset="58%" stopColor="var(--illustration-primary)" />
          <stop offset="100%" stopColor="var(--illustration-fin)" />
        </linearGradient>
      </defs>
      <g fill="none" strokeLinecap="round">
        {ARM_PATHS.map((path, index) => (
          <path
            key={path}
            d={path}
            stroke={index % 2 === 0 ? "var(--illustration-tentacle)" : "var(--illustration-secondary)"}
            strokeWidth={index === 0 || index === ARM_PATHS.length - 1 ? 6 : 9}
            opacity={index % 2 === 0 ? 0.85 : 0.65}
          />
        ))}
      </g>
      <path
        d="M395 81C427 42 479 19 521 17C510 51 473 74 442 93C465 90 502 89 534 104C508 129 454 143 413 135Z"
        fill="var(--illustration-fin)"
        opacity="0.55"
      />
      <path
        d="M267 146C274 114 313 103 353 94C425 75 472 73 512 74C477 106 445 136 380 163C336 182 301 193 279 172C270 164 266 155 267 146Z"
        fill={`url(#${gradientId})`}
      />
      <path
        d="M302 127L342 112L324 138ZM352 111L400 97L375 123ZM412 94L461 83L437 103ZM357 151L393 132L379 151ZM424 124L459 108L441 126Z"
        fill="var(--illustration-tentacle)"
        opacity="0.75"
      />
      <path
        d="M284 164L300 170L287 177ZM334 153L349 144L345 158ZM405 109L416 104L414 114ZM460 91L472 88L467 95Z"
        fill="var(--illustration-highlight)"
      />
      <circle cx="286" cy="150" r="5" fill="var(--illustration-ink)" />
    </svg>
  );
}
