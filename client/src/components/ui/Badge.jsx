import { getStatusBadgeClass } from '../../utils/statusColors';

export const Badge = ({ children, variant, className = '' }) => {
  const colorClass = getStatusBadgeClass(variant || children);
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium whitespace-nowrap ${colorClass} ${className}`}
    >
      {children}
    </span>
  );
};
