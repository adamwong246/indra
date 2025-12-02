export const getBannerStyle = () => ({
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    borderRadius: '12px',
    padding: '20px',
    marginBottom: '20px',
    color: 'white',
    position: 'relative' as const
});

export const getUserInfoStyle = () => ({
    display: 'flex',
    alignItems: 'center',
    gap: '15px',
    marginBottom: '10px'
});

export const getUserNameStyle = () => ({
    margin: 0,
    fontWeight: 'bold' as const
});

export const getTimeStyle = () => ({
    fontSize: '14px',
    opacity: 0.9
});
