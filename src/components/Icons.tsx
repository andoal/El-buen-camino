import React from 'react';

interface IconProps {
  className?: string;
}

const baseProps = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true as const,
};

export const PlusIcon: React.FC<IconProps> = ({ className = 'h-4 w-4' }) => (
  <svg {...baseProps} className={className}>
    <path d="M5 12h14" />
    <path d="M12 5v14" />
  </svg>
);

export const ArrowRightIcon: React.FC<IconProps> = ({ className = 'h-4 w-4' }) => (
  <svg {...baseProps} className={className}>
    <path d="M5 12h14" />
    <path d="m12 5 7 7-7 7" />
  </svg>
);

export const UploadIcon: React.FC<IconProps> = ({ className = 'h-4 w-4' }) => (
  <svg {...baseProps} className={className}>
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
    <polyline points="17 8 12 3 7 8" />
    <line x1="12" x2="12" y1="3" y2="15" />
  </svg>
);

export const DownloadIcon: React.FC<IconProps> = ({ className = 'h-4 w-4' }) => (
  <svg {...baseProps} className={className}>
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
    <polyline points="7 10 12 15 17 10" />
    <line x1="12" x2="12" y1="15" y2="3" />
  </svg>
);

export const SparklesIcon: React.FC<IconProps> = ({ className = 'h-4 w-4' }) => (
  <svg {...baseProps} className={className}>
    <path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z" />
  </svg>
);

export const CheckIcon: React.FC<IconProps> = ({ className = 'h-4 w-4' }) => (
  <svg {...baseProps} className={className}>
    <path d="M20 6 9 17l-5-5" />
  </svg>
);

export const AlertTriangleIcon: React.FC<IconProps> = ({ className = 'h-4 w-4' }) => (
  <svg {...baseProps} className={className}>
    <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3" />
    <path d="M12 9v4" />
    <path d="M12 17h.01" />
  </svg>
);

export const SlidersHorizontalIcon: React.FC<IconProps> = ({ className = 'h-4 w-4' }) => (
  <svg {...baseProps} className={className}>
    <line x1="21" x2="14" y1="4" y2="4" />
    <line x1="10" x2="3" y1="4" y2="4" />
    <line x1="21" x2="12" y1="12" y2="12" />
    <line x1="8" x2="3" y1="12" y2="12" />
    <line x1="21" x2="16" y1="20" y2="20" />
    <line x1="12" x2="3" y1="20" y2="20" />
    <line x1="14" x2="14" y1="2" y2="6" />
    <line x1="8" x2="8" y1="10" y2="14" />
    <line x1="16" x2="16" y1="18" y2="22" />
  </svg>
);

export const HelpCircleIcon: React.FC<IconProps> = ({ className = 'h-4 w-4' }) => (
  <svg {...baseProps} className={className}>
    <circle cx="12" cy="12" r="10" />
    <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
    <path d="M12 17h.01" />
  </svg>
);

export const PencilIcon: React.FC<IconProps> = ({ className = 'h-4 w-4' }) => (
  <svg {...baseProps} className={className}>
    <path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z" />
  </svg>
);

export const BanIcon: React.FC<IconProps> = ({ className = 'h-4 w-4' }) => (
  <svg {...baseProps} className={className}>
    <circle cx="12" cy="12" r="10" />
    <path d="m4.9 4.9 14.2 14.2" />
  </svg>
);

export const RotateCcwIcon: React.FC<IconProps> = ({ className = 'h-4 w-4' }) => (
  <svg {...baseProps} className={className}>
    <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
    <path d="M3 3v5h5" />
  </svg>
);

export const XIcon: React.FC<IconProps> = ({ className = 'h-4 w-4' }) => (
  <svg {...baseProps} className={className}>
    <path d="M18 6 6 18" />
    <path d="m6 6 12 12" />
  </svg>
);

export const Trash2Icon: React.FC<IconProps> = ({ className = 'h-4 w-4' }) => (
  <svg {...baseProps} className={className}>
    <path d="M3 6h18" />
    <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
    <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
    <line x1="10" x2="10" y1="11" y2="17" />
    <line x1="14" x2="14" y1="11" y2="17" />
  </svg>
);

export const LayoutDashboardIcon: React.FC<IconProps> = ({ className = 'h-5 w-5' }) => (
  <svg {...baseProps} className={className}>
    <rect width="7" height="9" x="3" y="3" rx="1" />
    <rect width="7" height="5" x="14" y="3" rx="1" />
    <rect width="7" height="9" x="14" y="12" rx="1" />
    <rect width="7" height="5" x="3" y="16" rx="1" />
  </svg>
);

export const LineChartIcon: React.FC<IconProps> = ({ className = 'h-5 w-5' }) => (
  <svg {...baseProps} className={className}>
    <path d="M3 3v16a2 2 0 0 0 2 2h16" />
    <path d="m19 9-5 5-4-4-3 3" />
  </svg>
);

export const ListOrderedIcon: React.FC<IconProps> = ({ className = 'h-5 w-5' }) => (
  <svg {...baseProps} className={className}>
    <line x1="10" x2="21" y1="6" y2="6" />
    <line x1="10" x2="21" y1="12" y2="12" />
    <line x1="10" x2="21" y1="18" y2="18" />
    <path d="M4 6h1v4" />
    <path d="M4 10h2" />
    <path d="M6 18H4c0-1 2-2 2-3s-1-1.5-2-1" />
  </svg>
);

export const SlidersIcon: React.FC<IconProps> = ({ className = 'h-5 w-5' }) => (
  <svg {...baseProps} className={className}>
    <line x1="4" x2="4" y1="21" y2="14" />
    <line x1="4" x2="4" y1="10" y2="3" />
    <line x1="12" x2="12" y1="21" y2="12" />
    <line x1="12" x2="12" y1="8" y2="3" />
    <line x1="20" x2="20" y1="21" y2="16" />
    <line x1="20" x2="20" y1="12" y2="3" />
    <line x1="2" x2="6" y1="14" y2="14" />
    <line x1="10" x2="14" y1="8" y2="8" />
    <line x1="18" x2="22" y1="16" y2="16" />
  </svg>
);

export const DatabaseIcon: React.FC<IconProps> = ({ className = 'h-4 w-4' }) => (
  <svg {...baseProps} className={className}>
    <ellipse cx="12" cy="5" rx="9" ry="3" />
    <path d="M3 5v14a9 3 0 0 0 18 0V5" />
    <path d="M3 12a9 3 0 0 0 18 0" />
  </svg>
);

export const CopyIcon: React.FC<IconProps> = ({ className = 'h-4 w-4' }) => (
  <svg {...baseProps} className={className}>
    <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
    <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
  </svg>
);

export const FileTextIcon: React.FC<IconProps> = ({ className = 'h-4 w-4' }) => (
  <svg {...baseProps} className={className}>
    <path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z" />
    <path d="M14 2v4a2 2 0 0 0 2 2h4" />
    <path d="M10 9H8" />
    <path d="M16 13H8" />
    <path d="M16 17H8" />
  </svg>
);

export const ArrowLeftIcon: React.FC<IconProps> = ({ className = 'h-4 w-4' }) => (
  <svg {...baseProps} className={className}>
    <path d="m12 19-7-7 7-7" />
    <path d="M19 12H5" />
  </svg>
);

export const SmartphoneIcon: React.FC<IconProps> = ({ className = 'h-4 w-4' }) => (
  <svg {...baseProps} className={className}>
    <rect width="14" height="20" x="5" y="2" rx="2" ry="2" />
    <path d="M12 18h.01" />
  </svg>
);

export const WifiOffIcon: React.FC<IconProps> = ({ className = 'h-4 w-4' }) => (
  <svg {...baseProps} className={className}>
    <path d="M12 20h.01" />
    <path d="M8.5 16.429a5 5 0 0 1 7 0" />
    <path d="M5 12.859a10 10 0 0 1 5.17-2.69" />
    <path d="M19 12.859a10 10 0 0 0-2.007-1.523" />
    <path d="M2 8.82a15 15 0 0 1 4.177-2.643" />
    <path d="M22 8.82a15 15 0 0 0-11.288-3.764" />
    <path d="m2 2 20 20" />
  </svg>
);
