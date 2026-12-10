import type { InputHTMLAttributes } from "react";

type Props = InputHTMLAttributes<HTMLInputElement> & {
  id: string;
  label: string;
  /** Per-field validation message (from lib/validation schemas). Shows a red border and the message under the input. */
  error?: string;
};

export default function FloatingInput({ id, label, error, ...props }: Props) {
  return (
    <div>
      <div className="relative">
        <input
          id={id}
          placeholder=" "
          aria-invalid={!!error}
          {...props}
          className={`peer w-full rounded-md border bg-transparent px-4 py-4 text-text-main outline-none transition-colors
                     ${
                       error
                         ? "border-red-500 hover:border-red-500 focus:border-2 focus:border-red-500 focus:px-[15px] focus:py-[15px]"
                         : "border-gray-400 hover:border-text-main focus:border-2 focus:border-primary focus:px-[15px] focus:py-[15px]"
                     }`}
        />
        <label
          htmlFor={id}
          className={`pointer-events-none absolute right-3 top-1/2 origin-right -translate-y-1/2 bg-white px-1
                     transition-all duration-200 ease-out
                     peer-focus:top-0 peer-focus:scale-75
                     peer-[:not(:placeholder-shown)]:top-0 peer-[:not(:placeholder-shown)]:scale-75
                     ${error ? "text-red-500 peer-focus:text-red-500" : "text-text-muted peer-focus:text-primary"}`}
        >
          {label}
        </label>
      </div>
      {error && (
        <p className="mt-1 text-red-500 text-sm" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
