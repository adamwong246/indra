import React, { createContext, useContext } from 'react';

interface BaseRouteContextType {
  baseRoute: string;
}

const BaseRouteContext = createContext<BaseRouteContextType | undefined>(undefined);

export const useBaseRoute = (): string => {
  const context = useContext(BaseRouteContext);
  if (context === undefined) {
    throw new Error('useBaseRoute must be used within a BaseRouteProvider');
  }
  return context.baseRoute;
};

interface BaseRouteProviderProps {
  baseRoute: string;
  children: React.ReactNode;
}

export const BaseRouteProvider: React.FC<BaseRouteProviderProps> = ({ 
  baseRoute, 
  children 
}) => {
  return (
    <BaseRouteContext.Provider value={{ baseRoute }}>
      {children}
    </BaseRouteContext.Provider>
  );
};
