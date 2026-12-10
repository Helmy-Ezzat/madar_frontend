// One source for button colour schemes. Colours only: size, weight, rounding
// and layout stay at the call site via className, so existing looks don't shift.
export type ButtonVariant = "primary" | "danger" | "warn" | "info";

export const BUTTON_VARIANTS: Record<ButtonVariant, string> = {
    primary: "bg-primary hover:bg-primary-hover text-white",
    danger: "border border-red-200 text-red-500 hover:bg-red-50",
    warn: "border border-amber-200 text-amber-600 hover:bg-amber-50",
    info: "border border-blue-200 text-blue-600 hover:bg-blue-50",
};

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
    variant?: ButtonVariant;
}

export default function Button({ variant = "primary", className = "", type = "button", ...rest }: ButtonProps) {
    return (
        <button
            type={type}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg transition disabled:opacity-60 cursor-pointer ${BUTTON_VARIANTS[variant]} ${className}`}
            {...rest}
        />
    );
}
