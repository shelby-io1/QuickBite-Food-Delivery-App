import React, { createContext, useContext, useMemo, useState } from 'react';

const RoleContext = createContext({ isAdmin: false, partnerStatus: null });

export function RoleProvider({ children, value }) {
  const [partnerStatus, setPartnerStatus] = useState(value?.partnerStatus ?? null);
  const [selectedMode, setSelectedMode] = useState('customer');
  const activeMode = value?.isAdmin ? 'admin' : ['pending', 'approved'].includes(partnerStatus) ? 'partner' : selectedMode;
  const setActiveMode = setSelectedMode;
  const contextValue = useMemo(() => ({ ...value, partnerStatus, setPartnerStatus, activeMode, setActiveMode }), [value, partnerStatus, activeMode]);
  return <RoleContext.Provider value={contextValue}>{children}</RoleContext.Provider>;
}
export const useRoles = () => useContext(RoleContext);
