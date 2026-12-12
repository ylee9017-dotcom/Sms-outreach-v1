import React from 'react';

export function BrandMark({
  className = 'h-7 w-9',
  idPrefix = 'brand',
}: {
  className?: string;
  idPrefix?: string;
}) {
  const safePrefix = idPrefix.replace(/[^a-zA-Z0-9_-]/g, '') || 'brand';
  const leftId = `vq-left-${safePrefix}`;
  const rightId = `vq-right-${safePrefix}`;

  return (
    <svg
      viewBox="-4 -4 315 211"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <linearGradient id={leftId} x1="0" y1="18" x2="189" y2="128" gradientUnits="userSpaceOnUse">
          <stop stopColor="#00F0ED" />
          <stop offset="0.45" stopColor="#00BBF4" />
          <stop offset="1" stopColor="#0744FF" />
        </linearGradient>
        <linearGradient id={rightId} x1="160" y1="92" x2="277" y2="-6" gradientUnits="userSpaceOnUse">
          <stop stopColor="#00D5FF" />
          <stop offset="0.25" stopColor="#1646FF" />
          <stop offset="0.63" stopColor="#9634F8" />
          <stop offset="1" stopColor="#E207F5" />
        </linearGradient>
      </defs>
      <path
        d="M 0 0 L 70 0 C 88 0 99 9 109 26 L 184 132 C 190 140 193 146 185 157 L 144 203 Z"
        fill={`url(#${leftId})`}
      />
      <path
        d="M 307 0 L 232 0 C 216 0 205 9 195 23 L 163 65 C 156 73 156 79 162 88 L 176 106 C 190 125 213 122 226 105 Z"
        fill={`url(#${rightId})`}
      />
    </svg>
  );
}
