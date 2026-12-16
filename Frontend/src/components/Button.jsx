const VARIANTS = {
  primary: 'bg-ink text-white',
  secondary: 'bg-surface border border-line',
  text: '',
};

export default function Button({ variant = 'primary', className = '', ...props }) {
  return (
    <button
      type="button"
      className={`inline-flex min-h-12 items-center justify-center rounded-full px-6 font-semibold whitespace-nowrap transition-transform duration-200 ease-lift hover:-translate-y-0.5 hover:scale-[1.02] ${VARIANTS[variant]} ${className}`}
      {...props}
    />
  );
}
