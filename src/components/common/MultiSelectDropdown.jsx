import { useEffect, useRef } from "react";
import { ChevronDown, X } from "lucide-react";

export default function MultiSelectDropdown({
  id,
  labelId,
  options = [],
  values = [],
  onChange,
  placeholder = "Select values",
  loading = false,
  disabled = false,
}) {
  const dropdownRef = useRef(null);
  const selectedOptions = options.filter((option) =>
    values.includes(String(option.id))
  );
  const isDisabled = disabled || loading;

  useEffect(() => {
    const closeOnOutsidePointer = (event) => {
      if (!dropdownRef.current?.contains(event.target)) {
        dropdownRef.current?.removeAttribute("open");
      }
    };

    document.addEventListener("pointerdown", closeOnOutsidePointer);
    return () =>
      document.removeEventListener("pointerdown", closeOnOutsidePointer);
  }, []);

  const toggleOption = (optionId) => {
    const value = String(optionId);
    onChange(
      values.includes(value)
        ? values.filter((selectedValue) => selectedValue !== value)
        : [...values, value]
    );
  };

  return (
    <details
      ref={dropdownRef}
      className={`group relative ${isDisabled ? "opacity-60" : ""}`}
    >
      <summary
        id={id}
        aria-labelledby={labelId}
        aria-disabled={isDisabled}
        onClick={(event) => {
          if (isDisabled) event.preventDefault();
        }}
        className="flex min-h-11 cursor-pointer list-none items-center gap-3 rounded-xl border border-border-default bg-white px-3.5 py-2.5 text-sm text-brand-navy outline-none transition hover:border-brand-teal/60 focus-visible:border-brand-teal focus-visible:ring-4 focus-visible:ring-brand-teal/10 [&::-webkit-details-marker]:hidden"
      >
        <span className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
          {selectedOptions.length === 0 ? (
            <span className="text-neutral-400">
              {loading ? "Loading..." : placeholder}
            </span>
          ) : (
            <>
              {selectedOptions.slice(0, 5).map((option) => (
                <span
                  key={option.id}
                  className="max-w-full truncate rounded-lg bg-brand-teal-soft px-2 py-1 text-xs font-medium text-brand-teal-dark"
                >
                  {option.name}
                </span>
              ))}
              {selectedOptions.length > 5 && (
                <span className="rounded-lg bg-surface-muted px-2 py-1 text-xs font-medium text-text-secondary">
                  +{selectedOptions.length - 5}
                </span>
              )}
            </>
          )}
        </span>
        <ChevronDown
          size={17}
          aria-hidden="true"
          className="shrink-0 text-neutral-500 transition-transform group-open:rotate-180"
        />
      </summary>

      <div
        className="absolute z-30 mt-2 max-h-64 w-full overflow-y-auto rounded-xl border border-border-default bg-white p-2 shadow-lg"
        role="group"
        aria-labelledby={labelId}
      >
        {options.length === 0 ? (
          <p className="px-3 py-2 text-sm text-neutral-500">
            {loading ? "Loading..." : "No options available."}
          </p>
        ) : (
          options.map((option) => {
            const value = String(option.id);
            const checked = values.includes(value);

            return (
              <label
                key={value}
                className="flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-text-secondary transition hover:bg-surface-subtle"
              >
                <input
                  type="checkbox"
                  checked={checked}
                  disabled={isDisabled}
                  onChange={() => toggleOption(value)}
                  className="h-4 w-4 rounded border-border-default accent-brand-teal"
                />
                <span className="min-w-0 flex-1 truncate">{option.name}</span>
                {checked && (
                  <X size={15} aria-hidden="true" className="text-brand-teal" />
                )}
              </label>
            );
          })
        )}

        {selectedOptions.length > 0 && (
          <div className="mt-1 border-t border-border-default pt-1">
            <button
              type="button"
              disabled={isDisabled}
              onClick={() => onChange([])}
              className="w-full rounded-lg px-3 py-2 text-left text-xs font-medium text-neutral-500 transition hover:bg-surface-subtle hover:text-brand-navy disabled:cursor-not-allowed"
            >
              Clear selection
            </button>
          </div>
        )}
      </div>
    </details>
  );
}
