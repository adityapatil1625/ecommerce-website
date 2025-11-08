import { createContext, useState, useContext, ReactNode } from 'react';

interface LoginModalContextType {
  showLogin: boolean;
  openLoginModal: () => void;
  closeLoginModal: () => void;
}

const LoginModalContext = createContext<LoginModalContextType | undefined>(undefined);

export const useLoginModal = () => {
  const context = useContext(LoginModalContext);
  if (!context) {
    throw new Error('useLoginModal must be used within a LoginModalProvider');
  }
  return context;
};

export const LoginModalProvider = ({ children }: { children: ReactNode }) => {
  const [showLogin, setShowLogin] = useState(false);

  return (
    <LoginModalContext.Provider
      value={{
        showLogin,
        openLoginModal: () => setShowLogin(true),
        closeLoginModal: () => setShowLogin(false)
      }}
    >
      {children}
    </LoginModalContext.Provider>
  );
};
