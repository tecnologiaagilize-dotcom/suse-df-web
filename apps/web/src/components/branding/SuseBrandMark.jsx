import React from 'react';

export default function SuseBrandMark({
  size = 'md',
  className = '',
  imageClassName = '',
  alt = 'Logótipo SUSE-DF',
}) {
  const sizeClasses = {
    sm: 'h-9 w-9',
    md: 'h-12 w-12',
    lg: 'h-16 w-16',
    xl: 'h-24 w-24',
  };

  return (
    <div className={`shrink-0 overflow-hidden ${sizeClasses[size] || sizeClasses.md} ${className}`}>
      <img
        src="/suse-icon.png"
        alt={alt}
        className={`h-full w-full object-contain ${imageClassName}`}
        draggable="false"
      />
    </div>
  );
}
