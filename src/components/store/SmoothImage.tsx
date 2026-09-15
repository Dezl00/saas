"use client";
import Image, { ImageProps } from "next/image";
import { useState } from "react";
import { ImageIcon } from "lucide-react";

export function SmoothImage({ wrapperClassName, fallbackIcon, ...props }: ImageProps & { fallbackIcon?: React.ReactNode, wrapperClassName?: string }) {
  const [isLoaded, setIsLoaded] = useState(false);
  const [hasError, setHasError] = useState(false);

  return (
    <div className={`relative w-full h-full overflow-hidden bg-surface-100 ${wrapperClassName || ""}`}>
      {(!isLoaded && !hasError) && (
        <div className="absolute inset-0 flex items-center justify-center animate-pulse bg-surface-200 z-0">
          <ImageIcon className="w-8 h-8 text-surface-400 opacity-50" />
        </div>
      )}
      {hasError ? (
        <div className="absolute inset-0 flex items-center justify-center bg-surface-100 z-0">
          {fallbackIcon || <ImageIcon className="w-8 h-8 text-surface-300" />}
        </div>
      ) : (
        <Image
          {...props}
          className={`${props.className || ""} transition-opacity duration-500 z-10 ${isLoaded ? "opacity-100" : "opacity-0"}`}
          onLoad={(e) => {
            setIsLoaded(true);
            if (props.onLoad) props.onLoad(e);
          }}
          onError={(e) => {
            setHasError(true);
            if (props.onError) props.onError(e);
          }}
        />
      )}
    </div>
  );
}


