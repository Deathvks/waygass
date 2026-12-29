import React from 'react';

export function GoogleMapsLogo({ className = 'w-4 h-4' }) {
  return (
    <svg
      className={className}
      viewBox="0 0 92.3 132.3"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        fill="#4285F4"
        d="M46.2 28.5c9.8 0 17.7 7.9 17.7 17.7 0 4.3-1.6 8.3-4.2 11.4 0 0 13.9-16.6 27.5-32.7-5.6-10.8-15.3-19-27-22.7L32.6 34.8c3.3-3.8 8.1-6.3 13.6-6.3z"
      />
      <path
        fill="#EA4335"
        d="M10.8 16.5C4.1 24.5 0 34.9 0 46.1c0 8.7 1.7 15.7 4.6 22l28-33.3-21.8-18.3z"
      />
      <path
        fill="#FBBC04"
        d="M46.2 63.8c-9.8 0-17.7-7.9-17.7-17.7 0-4.3 1.5-8.3 4.1-11.3l-28 33.3c4.8 10.6 12.8 19.2 21 29.9l34.1-40.5c-3.3 3.9-8.1 6.3-13.5 6.3z"
      />
      <path
        fill="#34A853"
        d="M59.1 109.2c15.4-24.1 33.3-35 33.3-63 0-7.7-1.9-14.9-5.2-21.3L25.6 98c2.6 3.4 5.3 7.3 7.9 11.3 9.4 14.5 6.8 23.1 12.8 23.1s3.4-8.7 12.8-23.2z"
      />
    </svg>
  );
}

export function AppleMapsLogo({ className = 'w-[18px] h-[18px]' }) {
  const clipId = React.useId();
  return (
    <svg
      className={className}
      viewBox="0 0 64 64"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <clipPath id={clipId}>
          <rect width="64" height="64" rx="14.5" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>
        {/* Base warm map canvas */}
        <rect width="64" height="64" fill="#EFECE6" />
        {/* Green park blocks */}
        <path d="M0 32 L34 32 L34 64 L0 64 Z" fill="#6CD155" />
        <path d="M40 0 L64 0 L64 26 L40 26 Z" fill="#D9ECFF" />
        {/* Main white road cross */}
        <rect x="31" y="0" width="9" height="64" fill="#FFFFFF" />
        <rect x="0" y="29" width="64" height="9" fill="#FFFFFF" />
        {/* Yellow secondary highway */}
        <rect x="0" y="31.5" width="64" height="4" fill="#FFD14D" />
        {/* Pink/coral arterial stripe */}
        <rect x="33.5" y="0" width="4" height="64" fill="#FF6B9E" />
        {/* Blue route arc */}
        <path
          d="M 10 64 C 14 44, 24 36, 46 28 C 53 25, 58 20, 64 12"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="12"
          strokeLinecap="round"
        />
        <path
          d="M 10 64 C 14 44, 24 36, 46 28 C 53 25, 58 20, 64 12"
          fill="none"
          stroke="#2E9BFF"
          strokeWidth="8"
          strokeLinecap="round"
        />
        {/* Navigation puck with white arrow */}
        <circle cx="44" cy="24" r="10.5" fill="#007AFF" stroke="#FFFFFF" strokeWidth="2.5" />
        <path d="M44 18 L48.5 28.5 L44 26 L39.5 28.5 Z" fill="#FFFFFF" />
        {/* Minimal Interstate shield */}
        <path
          d="M11 10 H24 C24 17 21 22 17.5 24.5 C14 22 11 17 11 10 Z"
          fill="#2B67D9"
          stroke="#FFFFFF"
          strokeWidth="1.2"
        />
        <path d="M11.6 10 H23.4 V13.5 H11.6 Z" fill="#E03131" />
      </g>
      <rect
        x="0.5"
        y="0.5"
        width="63"
        height="63"
        rx="14"
        fill="none"
        stroke="rgba(0,0,0,0.08)"
      />
    </svg>
  );
}

export function WazeLogo({ className = 'w-[18px] h-[18px]' }) {
  return (
    <svg
      className={className}
      viewBox="0 0 32 32"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <rect width="32" height="32" rx="7.5" fill="#33CCFF" />
      <g transform="translate(4 4)">
        {/* Crisp white ghost body */}
        <path
          fill="#FFFFFF"
          d="M13.218 1.217c2.558 0 4.967.994 6.78 2.807a9.525 9.525 0 0 1 2.807 6.78A9.526 9.526 0 0 1 20 17.585a9.647 9.647 0 0 1-6.78 2.807h-2.46a3.008 3.008 0 0 0-2.93-2.41 3.03 3.03 0 0 0-2.534 1.367v.024a8.945 8.945 0 0 1-2.41-1.788c-.844-.844-1.316-1.614-1.515-2.11a2.858 2.858 0 0 0 1.441-.846 2.959 2.959 0 0 0 .795-2.036v-1.789c0-2.11.696-4.197 2.012-5.861 1.863-2.385 4.62-3.726 7.6-3.726z"
        />
        {/* Official Waze outline, eyes, smile and solid dark wheels */}
        <path
          fill="#111217"
          d="M13.218 0C9.915 0 6.835 1.49 4.723 4.148c-1.515 1.913-2.31 4.272-2.31 6.706v1.739c0 .894-.62 1.738-1.862 1.813-.298.025-.547.224-.547.522-.05.82.82 2.31 2.012 3.502.82.844 1.788 1.515 2.832 2.036a3 3 0 0 0 2.955 3.528 2.966 2.966 0 0 0 2.931-2.385h2.509c.323 1.689 2.086 2.856 3.974 2.21 1.64-.546 2.36-2.409 1.763-3.924a12.84 12.84 0 0 0 1.838-1.465 10.73 10.73 0 0 0 3.18-7.65c0-2.882-1.118-5.589-3.155-7.625A10.899 10.899 0 0 0 13.218 0zm0 1.217c2.558 0 4.967.994 6.78 2.807a9.525 9.525 0 0 1 2.807 6.78A9.526 9.526 0 0 1 20 17.585a9.647 9.647 0 0 1-6.78 2.807h-2.46a3.008 3.008 0 0 0-2.93-2.41 3.03 3.03 0 0 0-2.534 1.367v.024a8.945 8.945 0 0 1-2.41-1.788c-.844-.844-1.316-1.614-1.515-2.11a2.858 2.858 0 0 0 1.441-.846 2.959 2.959 0 0 0 .795-2.036v-1.789c0-2.11.696-4.197 2.012-5.861 1.863-2.385 4.62-3.726 7.6-3.726zm-2.41 5.986a1.192 1.192 0 0 0-1.191 1.192 1.192 1.192 0 0 0 1.192 1.193A1.192 1.192 0 0 0 12 8.395a1.192 1.192 0 0 0-1.192-1.192zm7.204 0a1.192 1.192 0 0 0-1.192 1.192 1.192 1.192 0 0 0 1.192 1.193 1.192 1.192 0 0 0 1.192-1.193 1.192 1.192 0 0 0-1.192-1.192zm-7.377 4.769a.596.596 0 0 0-.546.845 4.813 4.813 0 0 0 4.346 2.757 4.77 4.77 0 0 0 4.347-2.757.596.596 0 0 0-.547-.845h-.025a.561.561 0 0 0-.521.348 3.59 3.59 0 0 1-3.254 2.061 3.591 3.591 0 0 1-3.254-2.061.64.64 0 0 0-.546-.348z"
        />
      </g>
    </svg>
  );
}
