import { useState } from "react";

export default function Avatar({
  src,
  name,
  alt,
  className = "",
  fallbackClassName = "",
}) {
  const [failedSrc, setFailedSrc] = useState("");
  const imageSrc = typeof src === "string" ? src.trim() : "";
  const initial = String(name ?? "").trim().charAt(0).toUpperCase() || "?";
  const accessibleName = alt || name || "User";

  if (imageSrc && failedSrc !== imageSrc) {
    return (
      <img
        src={imageSrc}
        alt={alt ?? name ?? ""}
        className={className}
        onError={() => setFailedSrc(imageSrc)}
      />
    );
  }

  return (
    <div
      role="img"
      aria-label={accessibleName}
      className={`flex shrink-0 items-center justify-center bg-brand-teal-soft font-semibold text-brand-teal-dark ${className} ${fallbackClassName}`}
    >
      {initial}
    </div>
  );
}
