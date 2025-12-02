import React from 'react';

interface NavButtonProps {
  label: string;
  icon?: string;
  isActive: boolean;
  onClick: () => void;
  onMouseEnter: (e: React.MouseEvent<HTMLButtonElement>) => void;
  onMouseLeave: (e: React.MouseEvent<HTMLButtonElement>) => void;
}

export const NavButton: React.FC<NavButtonProps> = ({
  label,
  icon,
  isActive,
  onClick,
  onMouseEnter,
  onMouseLeave,
}) => {
  return (
    <button
      style={{
        background: isActive ? '#611f69' : 'transparent',
        border: 'none',
        color: 'white',
        padding: '8px 16px',
        borderRadius: '20px',
        cursor: 'pointer',
        whiteSpace: 'nowrap',
        fontSize: '14px',
        transition: 'background-color 0.2s ease',
      }}
      onClick={onClick}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
    >
      {icon && <span>{icon}</span>}
      {label}
    </button>
  );
};
