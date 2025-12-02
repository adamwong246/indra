export const createHoverHandlers = (
  isActive: boolean,
  activeColor: string = '#611f69'
) => {
  const onMouseEnter = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (!isActive) {
      e.currentTarget.style.backgroundColor = activeColor;
    }
  };

  const onMouseLeave = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (!isActive) {
      e.currentTarget.style.backgroundColor = 'transparent';
    }
  };

  return { onMouseEnter, onMouseLeave };
};
