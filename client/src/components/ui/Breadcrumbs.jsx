import { Link } from 'react-router-dom';
import { ChevronRight, Home } from 'lucide-react';

export const Breadcrumbs = ({ items = [] }) => (
  <nav className="flex items-center gap-1.5 text-xs sm:text-sm text-slate-500 dark:text-slate-400 overflow-x-auto whitespace-nowrap">
    <Link to="/dashboard" className="hover:text-primary-600 flex items-center gap-1">
      <Home className="w-3.5 h-3.5" />
      <span className="hidden sm:inline">Home</span>
    </Link>
    {items.map((item, idx) => (
      <span key={idx} className="flex items-center gap-1.5">
        <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
        {item.to ? (
          <Link to={item.to} className="hover:text-primary-600">
            {item.label}
          </Link>
        ) : (
          <span className="font-medium text-slate-800 dark:text-slate-200">{item.label}</span>
        )}
      </span>
    ))}
  </nav>
);
