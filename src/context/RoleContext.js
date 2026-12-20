import React, { createContext, useContext, useMemo, useState } from 'react';

const RoleContext = createContext({ isAdmin: false, partnerStatus: null });

export function RoleProvider({ children, value }) {
  const [partnerStatus, setPartnerStatus] = useState(value?.partnerStatus ?? null);
  const contextValue = useMemo(() => ({ ...value, partnerStatus, setPartnerStatus }), [value, partnerStatus]);
  return <RoleContext.Provider value={contextValue}>{children}</RoleContext.Provider>;
}
export const useRoles = () => useContext(RoleContext);
